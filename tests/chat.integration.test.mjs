import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import test from "node:test";

const require = createRequire(resolve("apps/cloud/package.json"));
const { MongoClient, ObjectId } = require("mongodb");
const { AUTH_TEST_URL: url, AUTH_TEST_MONGODB_URI: uri, AUTH_TEST_DATABASE: databaseName, AUTH_TEST_SECRET: secret } = process.env;
const configured = [url, uri, databaseName, secret];

test("chat persists per user and creates one delivery per existing subscription", { skip: !configured.some(Boolean) }, async () => {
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
  const sessionIds = [new ObjectId(), new ObjectId()];
  const token = randomBytes(32).toString("hex");
  const otherToken = randomBytes(32).toString("hex");
  const request = (path, auth, options = {}) => fetch(new URL(path, base), { ...options, headers: { ...(auth ? { authorization: `Bearer ${auth}` } : {}), ...(options.headers || {}) } });
  const now = new Date();
  try {
    for (const [index, id] of [owner, other].entries()) {
      await db.collection("user").insertOne({ _id: id, name: "Chat Test", email: `${id}@example.test`, emailVerified: true, createdAt: now, updatedAt: now });
      await db.collection("session").insertOne({ _id: sessionIds[index], userId: id, token: index ? otherToken : token, createdAt: now, updatedAt: now, expiresAt: new Date(now.getTime() + 86400000) });
    }
    await db.collection("event_subscriptions").insertOne({ _id: `test-${owner}`, ownerId: owner.toHexString(), eventName: "message.created", callbackUrl: "https://example.test/hook", encryptedSecret: "test", expiresAt: new Date(now.getTime() + 86400000), verifiedAt: now });
    assert.equal((await request("/api/chat/messages", null)).status, 401);
    const id = randomUUID();
    const send = (text) => request("/api/chat/messages", token, { method: "POST", headers: { "content-type": "application/json", origin: base.origin }, body: JSON.stringify({ text, clientMessageId: id }) });
    assert.equal((await send("")).status, 400);
    const first = await send("Hello assistants");
    assert.equal(first.status, 200);
    const message = (await first.json()).message;
    assert.equal(message.text, "Hello assistants");
    assert.equal((await (await send("Hello assistants")).json()).message.id, message.id);
    assert.equal(await db.collection("chat_outbox").countDocuments({ ownerId: owner.toHexString(), messageId: message.id }), 1);
    assert.equal((await (await request("/api/chat/messages", otherToken)).json()).messages.length, 0);
    assert.equal((await (await request("/api/chat/messages", token)).json()).messages.length, 1);
  } finally {
    await Promise.all([
      db.collection("user").deleteMany({ _id: { $in: [owner, other] } }),
      db.collection("session").deleteMany({ _id: { $in: sessionIds } }),
      db.collection("chat_messages").deleteMany({ ownerId: { $in: [owner.toHexString(), other.toHexString()] } }),
      db.collection("chat_outbox").deleteMany({ ownerId: { $in: [owner.toHexString(), other.toHexString()] } }),
      db.collection("chat_rate_limits").deleteMany({ key: { $regex: `^(${owner.toHexString()}|${other.toHexString()}):` } }),
      db.collection("event_subscriptions").deleteOne({ _id: `test-${owner}` }),
    ]);
    await client.close();
  }
});
