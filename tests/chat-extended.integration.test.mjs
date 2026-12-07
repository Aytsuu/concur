import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import test from "node:test";
import { processOne } from "../apps/cloud/src/infrastructure/delivery/delivery.mjs";
import { encryptSecret } from "../apps/cloud/src/infrastructure/delivery/webhook.mjs";

const require = createRequire(resolve("apps/cloud/package.json"));
const { MongoClient, ObjectId } = require("mongodb");
const uri = process.env.INTEROP_TEST_MONGODB_URI;
const databaseName = process.env.INTEROP_TEST_DATABASE;

// This suite uses its own database; no real assistant endpoints or secrets are used.
test("durable delivery rechecks access and survives retries", { skip: !uri && !databaseName }, async (t) => {
  assert.ok(uri && databaseName, "Set INTEROP_TEST_MONGODB_URI and INTEROP_TEST_DATABASE together");
  assert.ok(["localhost", "127.0.0.1"].includes(new URL(uri).hostname), "Test database must be local");
  assert.match(databaseName, /^concur_interop_test_[a-z0-9]+$/, "Use a dedicated test database");
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await client.connect();
  const db = client.db(databaseName);
  const previousKey = process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY;
  process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  const ownerId = new ObjectId().toHexString();
  const clientId = `test-${randomUUID()}`;
  const secret = `whsec_${randomBytes(32).toString("base64")}`;
  const now = new Date();

  async function makeDelivery() {
    const messageId = new ObjectId();
    const subscriptionId = `test-${randomUUID()}`;
    const outboxId = new ObjectId();
    await db.collection("chat_messages").insertOne({
      _id: messageId, ownerId, role: "user", text: "A user message", createdAt: now,
    });
    await db.collection("event_subscriptions").insertOne({
      _id: subscriptionId, ownerId, clientId, eventName: "message.created",
      callbackUrl: "https://example.com/callback", encryptedSecret: encryptSecret(secret),
      verifiedAt: now, expiresAt: new Date(now.getTime() + 86400000),
    });
    await db.collection("chat_outbox").insertOne({
      _id: outboxId, ownerId, subscriptionId, messageId: messageId.toHexString(),
      status: "pending", attempts: 0, createdAt: now, nextAttemptAt: now,
    });
    return { messageId, subscriptionId, outboxId };
  }

  try {
    await db.collection("oauthConsent").insertOne({ userId: ownerId, clientId, scopes: ["mcp:tools"] });

    await t.test("delivers once with the correct owner-scoped message and stable event ID", async () => {
      const { messageId, subscriptionId, outboxId } = await makeDelivery();
      const received = [];
      const send = async (subscription, eventId, body) => {
        received.push({ subscription, eventId, body: JSON.parse(body) });
        return { status: 204, body: "" };
      };
      assert.equal(await processOne(db, { send, now }), true);
      assert.equal(await processOne(db, { send, now }), false);
      assert.equal(received.length, 1);
      assert.equal(received[0].subscription.id, subscriptionId);
      assert.equal(received[0].subscription.secret, secret);
      assert.equal(received[0].eventId, `evt_${outboxId}`);
      assert.equal(received[0].body.data.messageId, messageId.toHexString());
      assert.equal(received[0].body.data.text, "A user message");
      assert.equal((await db.collection("chat_outbox").findOne({ _id: outboxId })).status, "delivered");
    });

    await t.test("retries a failed delivery with the same event ID", async () => {
      const { outboxId } = await makeDelivery();
      const ids = [];
      const send = async (_subscription, eventId) => {
        ids.push(eventId);
        return { status: ids.length === 1 ? 503 : 200, body: "" };
      };
      assert.equal(await processOne(db, { send, now }), true);
      const pending = await db.collection("chat_outbox").findOne({ _id: outboxId });
      assert.equal(pending.status, "pending");
      assert.ok(pending.nextAttemptAt > now);
      assert.equal(await processOne(db, { send, now }), false);
      assert.equal(await processOne(db, { send, now: pending.nextAttemptAt }), true);
      assert.deepEqual(ids, [`evt_${outboxId}`, `evt_${outboxId}`]);
      const complete = await db.collection("chat_outbox").findOne({ _id: outboxId });
      assert.equal(complete.status, "delivered");
      assert.equal(complete.attempts, 2);
    });

    await t.test("concurrent workers claim one delivery only", async () => {
      const { outboxId } = await makeDelivery();
      let sent = 0;
      const send = async () => { sent += 1; return { status: 200, body: "" }; };
      const processed = await Promise.all([processOne(db, { send, now }), processOne(db, { send, now })]);
      assert.equal(processed.filter(Boolean).length, 1);
      assert.equal(sent, 1);
      assert.equal((await db.collection("chat_outbox").findOne({ _id: outboxId })).status, "delivered");
    });

    await t.test("one user message reaches each subscribed assistant once", async () => {
      const first = await makeDelivery();
      const second = await makeDelivery();
      await db.collection("chat_outbox").updateOne({ _id: second.outboxId }, { $set: { messageId: first.messageId.toHexString() } });
      const received = [];
      const send = async (subscription, eventId, body) => {
        received.push({ subscriptionId: subscription.id, eventId, messageId: JSON.parse(body).data.messageId });
        return { status: 200, body: "" };
      };
      await processOne(db, { send, now });
      await processOne(db, { send, now });
      assert.equal(received.length, 2);
      assert.deepEqual(new Set(received.map((item) => item.subscriptionId)), new Set([first.subscriptionId, second.subscriptionId]));
      assert.equal(new Set(received.map((item) => item.eventId)).size, 2);
      assert.deepEqual(new Set(received.map((item) => item.messageId)), new Set([first.messageId.toHexString()]));
    });

    await t.test("a later worker recovers a delivery after its lease expires", async () => {
      const { outboxId } = await makeDelivery();
      await db.collection("chat_outbox").updateOne({ _id: outboxId }, {
        $set: { status: "processing", leaseId: "crashed-worker", leaseUntil: new Date(now.getTime() - 1), attempts: 1 },
      });
      let sent = 0;
      assert.equal(await processOne(db, { now, send: async () => { sent += 1; return { status: 200, body: "" }; } }), true);
      assert.equal(sent, 1);
      const recovered = await db.collection("chat_outbox").findOne({ _id: outboxId });
      assert.equal(recovered.status, "delivered");
      assert.equal(recovered.attempts, 2);
    });

    await t.test("does not contact a callback after access is revoked", async () => {
      const { outboxId } = await makeDelivery();
      await db.collection("oauthConsent").deleteOne({ userId: ownerId, clientId });
      let called = false;
      const send = async () => { called = true; return { status: 200, body: "" }; };
      assert.equal(await processOne(db, { send, now }), true);
      assert.equal(called, false);
      assert.equal((await db.collection("chat_outbox").findOne({ _id: outboxId })).status, "failed");
    });
  } finally {
    await Promise.all([
      db.collection("chat_messages").deleteMany({ ownerId }),
      db.collection("chat_outbox").deleteMany({ ownerId }),
      db.collection("event_subscriptions").deleteMany({ ownerId }),
      db.collection("oauthConsent").deleteMany({ userId: ownerId, clientId }),
    ]);
    if (previousKey === undefined) delete process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY;
    else process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY = previousKey;
    await client.close();
  }
});
