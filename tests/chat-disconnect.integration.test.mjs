import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import test from "node:test";
import { processOne } from "../apps/cloud/src/infrastructure/delivery/delivery.mjs";

const require = createRequire(resolve("apps/cloud/package.json"));
const { MongoClient, ObjectId } = require("mongodb");
const { AUTH_TEST_URL: url, AUTH_TEST_MONGODB_URI: uri, AUTH_TEST_DATABASE: databaseName, AUTH_TEST_SECRET: secret } = process.env;
const configured = [url, uri, databaseName, secret];

test("disconnect revokes only the signed-in user's Dot access", { skip: !configured.some(Boolean) }, async () => {
  assert.ok(configured.every(Boolean));
  const base = new URL(url);
  assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
  assert.ok(["localhost", "127.0.0.1"].includes(new URL(uri).hostname));
  assert.match(databaseName, /^concur_auth_test_[a-z0-9]+$/);
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(databaseName);
  const owner = new ObjectId();
  const other = new ObjectId();
  const sessionId = new ObjectId();
  const token = randomBytes(32).toString("hex");
  const dotClient = `dot-${owner}`;
  const unrelatedClient = `other-${owner}`;
  const ids = [`dot-${owner}`, `dot-${other}`, `other-${owner}`];
  const now = new Date();
  try {
    await db.collection("user").insertOne({ _id: owner, name: "Disconnect Test", email: `${owner}@example.test`, emailVerified: true, createdAt: now, updatedAt: now });
    await db.collection("session").insertOne({ _id: sessionId, userId: owner, token, createdAt: now, updatedAt: now, expiresAt: new Date(now.getTime() + 86400000) });
    await db.collection("event_subscriptions").insertMany([
      { _id: ids[0], ownerId: owner.toHexString(), provider: "dot", clientId: dotClient },
      { _id: ids[1], ownerId: other.toHexString(), provider: "dot", clientId: dotClient },
      { _id: ids[2], ownerId: owner.toHexString(), provider: "other", clientId: unrelatedClient },
    ]);
    await db.collection("oauthConsent").insertMany([
      { userId: owner, clientId: dotClient, scopes: ["mcp:tools"] },
      { userId: other, clientId: dotClient, scopes: ["mcp:tools"] },
      { userId: owner, clientId: unrelatedClient, scopes: ["mcp:tools"] },
    ]);
    await db.collection("oauthRefreshToken").insertMany([
      { userId: owner, clientId: dotClient, token: randomUUID() },
      { userId: other, clientId: dotClient, token: randomUUID() },
    ]);
    const endpoint = new URL("/api/chat/connections", base);
    assert.equal((await fetch(endpoint, { method: "DELETE" })).status, 401);
    const disconnected = await fetch(endpoint, { method: "DELETE", headers: { authorization: `Bearer ${token}` } });
    assert.equal(disconnected.status, 200);
    const disconnectResult = await disconnected.json();
    assert.equal(disconnectResult.success, true);
    assert.equal(disconnectResult.revoked, true);
    assert.equal(disconnectResult.remoteCleanup, "unavailable");
    assert.match(disconnectResult.instruction, /stop or remove the Concur monitoring task/);
    assert.equal(await db.collection("event_subscriptions").countDocuments({ _id: ids[0] }), 0);
    assert.equal(await db.collection("event_subscriptions").countDocuments({ _id: { $in: ids.slice(1) } }), 2);
    assert.equal(await db.collection("oauthConsent").countDocuments({ userId: owner, clientId: dotClient }), 0);
    assert.equal(await db.collection("oauthConsent").countDocuments({ userId: other, clientId: dotClient }), 1);
    assert.equal(await db.collection("oauthConsent").countDocuments({ userId: owner, clientId: unrelatedClient }), 1);
    assert.equal(await db.collection("oauthRefreshToken").countDocuments({ userId: owner, clientId: dotClient }), 0);
    assert.equal(await db.collection("oauthRefreshToken").countDocuments({ userId: other, clientId: dotClient }), 1);
    const revocationKey = createHash("sha256").update(JSON.stringify([owner.toHexString(), dotClient])).digest("hex");
    const cutoff = await db.collection("mcp_token_revocations").findOne({ _id: revocationKey });
    assert.ok(cutoff.revokedThrough >= Math.floor(now.getTime() / 1000));
    assert.equal((await fetch(endpoint, { method: "DELETE", headers: { authorization: `Bearer ${token}` } })).status, 200);
    // Simulate a subscribe call that was already in flight at disconnect and
    // finishes after a later reauthorization. It must not reactivate.
    await db.collection("event_subscriptions").insertOne({ _id: ids[0], ownerId: owner.toHexString(), provider: "dot", clientId: dotClient, eventName: "message.created", tokenIssuedAt: cutoff.revokedThrough, verifiedAt: now, expiresAt: new Date(now.getTime() + 86400000) });
    await db.collection("oauthConsent").insertOne({ userId: owner, clientId: dotClient, scopes: ["mcp:tools"] });
    const connections = await (await fetch(endpoint, { headers: { authorization: `Bearer ${token}` } })).json();
    assert.equal(connections.connections.find((item) => item.id === "dot").status, "disconnected");
    const sent = await fetch(new URL("/api/chat/messages", base), { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ text: "No stale delivery", clientMessageId: randomUUID() }) });
    assert.equal(sent.status, 200);
    const messageId = (await sent.json()).message.id;
    assert.equal(await db.collection("chat_outbox").countDocuments({ ownerId: owner.toHexString(), subscriptionId: ids[0] }), 0);
    const outboxId = new ObjectId();
    await db.collection("chat_outbox").insertOne({ _id: outboxId, ownerId: owner.toHexString(), subscriptionId: ids[0], messageId, status: "pending", attempts: 0, createdAt: now, nextAttemptAt: now });
    let delivered = false;
    await processOne(db, { now: new Date(), send: async () => { delivered = true; return { status: 200 }; } });
    assert.equal(delivered, false);
    assert.equal((await db.collection("chat_outbox").findOne({ _id: outboxId })).status, "failed");
    await db.collection("chat_outbox").deleteOne({ _id: outboxId });
    // A new subscription uses the same deterministic ID. A queued event from
    // the preceding authorization still must not reach that new subscription.
    await db.collection("event_subscriptions").updateOne({ _id: ids[0] }, { $set: { tokenIssuedAt: cutoff.revokedThrough + 1 } });
    const oldOutbox = new ObjectId();
    await db.collection("chat_outbox").insertOne({ _id: oldOutbox, ownerId: owner.toHexString(), subscriptionId: ids[0], messageId, revocationGeneration: -1, status: "pending", attempts: 0, createdAt: now, nextAttemptAt: now });
    await processOne(db, { now: new Date(), send: async () => { delivered = true; return { status: 200 }; } });
    assert.equal(delivered, false);
    assert.equal((await db.collection("chat_outbox").findOne({ _id: oldOutbox })).status, "failed");
  } finally {
    await db.collection("user").deleteOne({ _id: owner });
    await db.collection("session").deleteOne({ _id: sessionId });
    await db.collection("event_subscriptions").deleteMany({ _id: { $in: ids } });
    await db.collection("oauthConsent").deleteMany({ clientId: { $in: [dotClient, unrelatedClient] } });
    await db.collection("oauthRefreshToken").deleteMany({ clientId: dotClient });
    await db.collection("mcp_token_revocations").deleteOne({ _id: createHash("sha256").update(JSON.stringify([owner.toHexString(), dotClient])).digest("hex") });
    await db.collection("chat_messages").deleteMany({ ownerId: owner.toHexString() });
    await db.collection("chat_outbox").deleteMany({ ownerId: owner.toHexString() });
    await db.collection("chat_rate_limits").deleteMany({ key: { $regex: `^${owner}:` } });
    await client.close();
  }
});
