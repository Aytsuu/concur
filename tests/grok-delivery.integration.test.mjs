import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import test from "node:test";
import { processOne } from "../apps/cloud/src/infrastructure/delivery/delivery.mjs";
import { encryptSecret } from "../apps/cloud/src/infrastructure/delivery/webhook.mjs";

const require = createRequire(resolve("apps/cloud/package.json"));
const { MongoClient, ObjectId } = require("mongodb");
const { GROK_WORKER_TEST_URI: uri, GROK_WORKER_TEST_DATABASE: databaseName } = process.env;

test("Grok delivery enforces authorization and handles uncertain results", { skip: !uri && !databaseName }, async (t) => {
  assert.ok(uri && databaseName, "Set GROK_WORKER_TEST_URI and GROK_WORKER_TEST_DATABASE together");
  assert.ok(["localhost", "127.0.0.1"].includes(new URL(uri).hostname));
  assert.match(databaseName, /^concur_grok_worker_test_[a-z0-9]+$/);
  const mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await mongo.connect();
  const db = mongo.db(databaseName);
  const oldKey = process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY;
  process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  const ownerId = new ObjectId().toHexString();
  const generation = randomUUID();
  const clientId = `synthetic-grok-${randomUUID()}`;
  const url = "https://example.com/grok-routine";
  const key = `test-${randomBytes(16).toString("hex")}`;
  const now = new Date();

  async function enqueue() {
    const messageId = new ObjectId();
    const id = new ObjectId();
    await db.collection("chat_messages").insertOne({ _id: messageId, ownerId, role: "user", text: "Hello Grok", createdAt: now });
    await db.collection("chat_outbox").insertOne({
      _id: id, provider: "grok", grokConnectionId: ownerId, connectionGeneration: generation,
      ownerId, messageId: messageId.toHexString(), status: "pending", attempts: 0, createdAt: now, nextAttemptAt: now,
    });
    return { id, messageId: messageId.toHexString() };
  }

  try {
    await db.collection("grok_connections").insertOne({ _id: ownerId, encryptedUrl: encryptSecret(url), encryptedKey: encryptSecret(key), generation, createdAt: now, updatedAt: now });
    await db.collection("grok_mcp_bindings").insertOne({ _id: ownerId, clientId, generation, authorizedAt: now, tokenIssuedAt: Math.floor(now.getTime() / 1000), expiresAt: new Date(now.getTime() + 86400000) });
    await db.collection("oauthConsent").insertOne({ userId: ownerId, clientId, scopes: ["mcp:tools"] });

    await t.test("delivers the original user message once to the configured routine", async () => {
      const item = await enqueue();
      const received = [];
      assert.equal(await processOne(db, { now, sendGrok: async (connection, body) => {
        received.push({ connection, body: JSON.parse(body) });
        return { status: 200 };
      } }), true);
      assert.equal(received.length, 1);
      assert.equal(received[0].connection.url, url);
      assert.equal(received[0].connection.key, key);
      assert.equal(received[0].body.messageId, item.messageId);
      assert.equal(received[0].body.text, "Hello Grok");
      assert.equal((await db.collection("chat_outbox").findOne({ _id: item.id })).status, "delivered");
    });

    await t.test("a timeout stays uncertain and is not automatically retried", async () => {
      const item = await enqueue();
      let attempts = 0;
      const sendGrok = async () => { attempts += 1; throw new Error("simulated timeout"); };
      assert.equal(await processOne(db, { now, sendGrok }), true);
      assert.equal((await db.collection("chat_outbox").findOne({ _id: item.id })).status, "uncertain");
      assert.equal(await processOne(db, { now: new Date(now.getTime() + 120000), sendGrok }), false);
      assert.equal(attempts, 1);
    });

    await t.test("a lost worker lease does not trigger an automatic duplicate run", async () => {
      const item = await enqueue();
      await db.collection("chat_outbox").updateOne({ _id: item.id }, { $set: { status: "processing", leaseId: "lost-worker", leaseUntil: new Date(now.getTime() - 1000), attempts: 1 } });
      let sent = false;
      await processOne(db, { now, sendGrok: async () => { sent = true; return { status: 200 }; } });
      assert.equal(sent, false);
      assert.equal((await db.collection("chat_outbox").findOne({ _id: item.id })).status, "uncertain");
    });

    await t.test("a provider rejection is not reported as delivery", async () => {
      const item = await enqueue();
      assert.equal(await processOne(db, { now, sendGrok: async () => ({ status: 401 }) }), true);
      const delivery = await db.collection("chat_outbox").findOne({ _id: item.id });
      assert.equal(delivery.status, "failed");
      assert.equal(delivery.failure, "delivery_rejected");
      assert.equal(await processOne(db, { now: new Date(now.getTime() + 120000), sendGrok: async () => { throw new Error("must not retry"); } }), false);
    });

    await t.test("replacing a routine cannot redirect an earlier queued message", async () => {
      const item = await enqueue();
      await db.collection("grok_connections").updateOne({ _id: ownerId }, { $set: { generation: randomUUID() } });
      let contacted = false;
      assert.equal(await processOne(db, { now, sendGrok: async () => { contacted = true; return { status: 200 }; } }), true);
      assert.equal(contacted, false);
      assert.equal((await db.collection("chat_outbox").findOne({ _id: item.id })).status, "failed");
      await db.collection("grok_connections").updateOne({ _id: ownerId }, { $set: { generation } });
    });

    await t.test("revoked consent prevents contacting Grok", async () => {
      const item = await enqueue();
      await db.collection("oauthConsent").deleteOne({ userId: ownerId, clientId });
      let sent = false;
      assert.equal(await processOne(db, { now, sendGrok: async () => { sent = true; return { status: 200 }; } }), true);
      assert.equal(sent, false);
      assert.equal((await db.collection("chat_outbox").findOne({ _id: item.id })).status, "failed");
    });
  } finally {
    await Promise.all([
      db.collection("grok_connections").deleteMany({ _id: ownerId }),
      db.collection("grok_mcp_bindings").deleteMany({ _id: ownerId }),
      db.collection("oauthConsent").deleteMany({ userId: ownerId, clientId }),
      db.collection("chat_messages").deleteMany({ ownerId }),
      db.collection("chat_outbox").deleteMany({ ownerId }),
    ]);
    if (oldKey === undefined) delete process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY;
    else process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY = oldKey;
    await mongo.close();
  }
});
