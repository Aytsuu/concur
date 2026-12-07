import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import test from "node:test";
import { processOne } from "../apps/cloud/src/infrastructure/delivery/delivery.mjs";
import { encryptSecret } from "../apps/cloud/src/infrastructure/delivery/webhook.mjs";

const require = createRequire(resolve("apps/cloud/package.json"));
const { MongoClient, ObjectId } = require("mongodb");
const { OPENBOT_WORKER_TEST_URI: uri, OPENBOT_WORKER_TEST_DATABASE: databaseName } = process.env;

test("OpenBot outbox retries safely and stops when a connection is replaced", { skip: !uri && !databaseName }, async () => {
  assert.ok(uri && databaseName);
  assert.ok(["localhost", "127.0.0.1"].includes(new URL(uri).hostname));
  assert.match(databaseName, /^concur_openbot_worker_test_[a-z0-9]+$/);
  const mongo = new MongoClient(uri);
  await mongo.connect();
  const db = mongo.db(databaseName);
  const oldKey = process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY;
  process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  const ownerId = new ObjectId().toHexString();
  const generation = randomUUID();
  const authorizationGeneration = randomUUID();
  const now = new Date();
  const messageId = new ObjectId();
  const itemId = new ObjectId();
  try {
    await db.collection("openbot_connections").insertOne({ _id: ownerId, encryptedUrl: encryptSecret("https://signal.openbot.run/v1/webhooks/test"), encryptedSecret: encryptSecret(`whsec_${randomBytes(32).toString("base64")}`), generation, authorizationGeneration });
    await db.collection("openbot_oauth_grants").insertOne({ _id: ownerId, generation: authorizationGeneration, active: true });
    await db.collection("oauthConsent").insertOne({ userId: ownerId, clientId: "https://openbot.run/oauth/mcp-client.json", scopes: ["mcp:tools"] });
    await db.collection("chat_messages").insertOne({ _id: messageId, ownerId, role: "user", text: "Hello", createdAt: now });
    await db.collection("chat_outbox").insertOne({ _id: itemId, provider: "openbot", ownerId, connectionGeneration: generation, messageId: messageId.toHexString(), status: "pending", attempts: 0, createdAt: now, nextAttemptAt: now });
    const received = [];
    const sendOpenBot = async (_connection, deliveryId, body) => { received.push({ deliveryId, body }); return { status: received.length === 1 ? 503 : 202 }; };
    await processOne(db, { now, sendOpenBot });
    assert.equal((await db.collection("chat_outbox").findOne({ _id: itemId })).status, "pending");
    await processOne(db, { now: new Date(now.getTime() + 120000), sendOpenBot });
    assert.equal((await db.collection("chat_outbox").findOne({ _id: itemId })).status, "delivered");
    assert.deepEqual(received[0], received[1]);
    const event = JSON.parse(received[0].body);
    assert.equal(event.type, "concur.message.created");
    assert.equal(event.data.messageId, messageId.toHexString());
    assert.match(event.data.idempotencyKey, /^[0-9a-f]{8}-[0-9a-f-]{27}$/);

    const staleId = new ObjectId();
    await db.collection("chat_outbox").insertOne({ _id: staleId, provider: "openbot", ownerId, connectionGeneration: generation, messageId: messageId.toHexString(), status: "pending", attempts: 0, createdAt: now, nextAttemptAt: now });
    await db.collection("openbot_connections").updateOne({ _id: ownerId }, { $set: { generation: randomUUID() } });
    await processOne(db, { now, sendOpenBot: async () => { throw new Error("Must not send"); } });
    assert.equal((await db.collection("chat_outbox").findOne({ _id: staleId })).status, "failed");

    await db.collection("openbot_connections").updateOne({ _id: ownerId }, { $set: { generation } });
    const expiredId = new ObjectId();
    await db.collection("chat_outbox").insertOne({ _id: expiredId, provider: "openbot", ownerId, connectionGeneration: generation, messageId: messageId.toHexString(), status: "processing", leaseUntil: new Date(now.getTime() - 1000), attempts: 1, createdAt: new Date(now.getTime() - 8 * 86400000), nextAttemptAt: now });
    await processOne(db, { now, sendOpenBot: async () => { throw new Error("Must not send"); } });
    assert.equal((await db.collection("chat_outbox").findOne({ _id: expiredId })).failure, "delivery_expired");

    const deniedId = new ObjectId();
    await db.collection("chat_outbox").insertOne({ _id: deniedId, provider: "openbot", ownerId, connectionGeneration: generation, messageId: messageId.toHexString(), status: "pending", attempts: 0, createdAt: now, nextAttemptAt: now });
    await processOne(db, { now, sendOpenBot: async () => ({ status: 401 }) });
    assert.equal((await db.collection("chat_outbox").findOne({ _id: deniedId })).failure, "delivery_rejected");

    const revokedId = new ObjectId();
    await db.collection("chat_outbox").insertOne({ _id: revokedId, provider: "openbot", ownerId, connectionGeneration: generation, messageId: messageId.toHexString(), status: "pending", attempts: 0, createdAt: now, nextAttemptAt: now });
    await db.collection("oauthConsent").deleteMany({ userId: ownerId });
    await processOne(db, { now, sendOpenBot: async () => { throw new Error("Must not send"); } });
    assert.equal((await db.collection("chat_outbox").findOne({ _id: revokedId })).failure, "authorization_or_message_unavailable");
  } finally {
    await Promise.all(["openbot_connections", "openbot_oauth_grants", "chat_messages", "chat_outbox", "oauthConsent"].map((name) => db.collection(name).deleteMany(name === "openbot_connections" || name === "openbot_oauth_grants" ? { _id: ownerId } : name === "oauthConsent" ? { userId: ownerId } : { ownerId })));
    if (oldKey === undefined) delete process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY; else process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY = oldKey;
    await mongo.close();
  }
});
