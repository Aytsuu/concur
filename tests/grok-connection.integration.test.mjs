import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import test from "node:test";

const require = createRequire(resolve("apps/cloud/package.json"));
const { MongoClient, ObjectId } = require("mongodb");
const { GROK_TEST_URL: url, GROK_TEST_MONGODB_URI: uri, GROK_TEST_DATABASE: databaseName } = process.env;
const configured = [url, uri, databaseName];

// The suite uses a separate local cloud server and a disposable test database.
test("Grok webhook settings are private, owner-scoped and revocable", { skip: !configured.some(Boolean) }, async (t) => {
  assert.ok(configured.every(Boolean), "Set GROK_TEST_URL, GROK_TEST_MONGODB_URI and GROK_TEST_DATABASE together");
  const base = new URL(url);
  assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
  assert.ok(["localhost", "127.0.0.1"].includes(new URL(uri).hostname));
  assert.match(databaseName, /^concur_grok_test_[a-z0-9]+$/);
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await client.connect();
  const db = client.db(databaseName);
  const users = [new ObjectId(), new ObjectId()];
  const sessionIds = users.map(() => new ObjectId());
  const tokens = users.map(() => randomBytes(32).toString("hex"));
  const callback = "https://example.com/grok-routine";
  const webhookKey = `grok-test-${randomBytes(16).toString("hex")}`;
  const now = new Date();
  const request = (path, token, init = {}) => fetch(new URL(path, base), {
    ...init,
    headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...init.headers },
  });
  const put = (token, payload) => request("/api/chat/grok", token, {
    method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(payload),
  });

  try {
    for (const [index, id] of users.entries()) {
      await db.collection("user").insertOne({ _id: id, name: "Grok test", email: `${id}@example.test`, emailVerified: true, createdAt: now, updatedAt: now });
      await db.collection("session").insertOne({ _id: sessionIds[index], userId: id, token: tokens[index], createdAt: now, updatedAt: now, expiresAt: new Date(Date.now() + 86400000) });
    }

    await t.test("requires a signed-in user and rejects unsafe destinations", async () => {
      assert.equal((await put(null, { url: callback, key: webhookKey })).status, 401);
      for (const unsafe of ["http://example.com/hook", "https://127.0.0.1/hook", "https://user@example.com/hook", "https://example.com/hook#fragment"]) {
        const response = await put(tokens[0], { url: unsafe, key: webhookKey });
        assert.ok(response.status >= 400, "An unsafe callback must not be accepted");
      }
    });

    await t.test("protects settings at rest and does not expose them to other users", async () => {
      const response = await put(tokens[0], { url: callback, key: webhookKey });
      assert.ok(response.ok, `Saving webhook failed (${response.status})`);
      const visible = await response.text();
      assert.ok(!visible.includes(webhookKey));
      const record = await db.collection("grok_connections").findOne({ _id: users[0].toHexString() });
      assert.ok(record, "Expected an owner-scoped saved connection");
      assert.ok(!JSON.stringify(record).includes(webhookKey), "Bearer key must be encrypted at rest");
      assert.ok(!JSON.stringify(record).includes(callback), "Callback URL must be encrypted at rest");
      for (const token of tokens) {
        const read = await request("/api/chat/grok", token);
        assert.equal(read.status, 200);
        const body = await read.text();
        assert.ok(!body.includes(webhookKey));
        if (token === tokens[1]) assert.ok(!body.includes(callback));
      }
      assert.equal(await db.collection("grok_connections").countDocuments({ _id: users[1].toHexString() }), 0);
    });

    await t.test("reports an existing connector without revealing its credentials", async () => {
      const ownerId = users[0].toHexString();
      const before = await (await request("/api/chat/grok", tokens[0])).json();
      assert.equal(before.clientConfigured, false);
      const connection = await db.collection("grok_connections").findOne({ _id: ownerId });
      const clientId = `synthetic-${randomBytes(16).toString("hex")}`;
      await db.collection("grok_oauth_clients").insertOne({ _id: ownerId, clientId, generation: connection.generation });
      const response = await request("/api/chat/grok", tokens[0]);
      const body = await response.text();
      assert.equal(JSON.parse(body).clientConfigured, true);
      assert.ok(!body.includes(clientId), "Connector credentials must not be exposed by the status endpoint");
      const other = await (await request("/api/chat/grok", tokens[1])).json();
      assert.equal(other.clientConfigured, false);
    });

    await t.test("updating the routine keeps the existing connector and authorization", async () => {
      const ownerId = users[0].toHexString();
      const original = await db.collection("grok_connections").findOne({ _id: ownerId });
      const existingClient = await db.collection("grok_oauth_clients").findOne({ _id: ownerId });
      await db.collection("grok_mcp_bindings").insertOne({ _id: ownerId, clientId: existingClient.clientId, generation: original.generation, tokenIssuedAt: 1, expiresAt: new Date(Date.now() + 86400000) });
      await db.collection("grok_persistent_grants").insertOne({ _id: ownerId, clientId: existingClient.clientId, generation: original.generation, active: true });
      await db.collection("grok_refresh_bindings").insertOne({ ownerId, clientId: existingClient.clientId, generation: original.generation });
      assert.equal((await put(tokens[0], { url: callback, key: `${webhookKey}-updated` })).status, 200);
      const updated = await db.collection("grok_connections").findOne({ _id: ownerId });
      assert.notEqual(updated.generation, original.generation);
      const client = await db.collection("grok_oauth_clients").findOne({ _id: ownerId });
      assert.equal(client.clientId, existingClient.clientId);
      assert.equal(client.generation, updated.generation);
      for (const name of ["grok_mcp_bindings", "grok_persistent_grants"]) {
        assert.equal((await db.collection(name).findOne({ _id: ownerId })).generation, updated.generation);
      }
      assert.equal((await db.collection("grok_refresh_bindings").findOne({ ownerId })).generation, updated.generation);
    });

    await t.test("disconnect is owner-scoped and idempotent", async () => {
      const other = await request("/api/chat/grok", tokens[1], { method: "DELETE" });
      assert.ok(other.ok);
      assert.ok(await db.collection("grok_connections").findOne({ _id: users[0].toHexString() }));
      const disconnected = await request("/api/chat/grok", tokens[0], { method: "DELETE" });
      assert.ok(disconnected.ok);
      const disconnectResult = await disconnected.json();
      assert.equal(disconnectResult.revoked, true);
      assert.equal(disconnectResult.remoteCleanup, "unavailable");
      assert.match(disconnectResult.instruction, /Grok Bot/);
      assert.ok((await request("/api/chat/grok", tokens[0], { method: "DELETE" })).ok);
      assert.equal(await db.collection("grok_connections").countDocuments({ _id: users[0].toHexString() }), 0);
    });
  } finally {
    const ids = users.map((user) => user.toHexString());
    await Promise.all([
      db.collection("user").deleteMany({ _id: { $in: users } }),
      db.collection("session").deleteMany({ _id: { $in: sessionIds } }),
      db.collection("grok_connections").deleteMany({ _id: { $in: ids } }),
      db.collection("grok_oauth_clients").deleteMany({ _id: { $in: ids } }),
      db.collection("grok_mcp_bindings").deleteMany({ _id: { $in: ids } }),
      db.collection("grok_persistent_grants").deleteMany({ _id: { $in: ids } }),
      db.collection("grok_refresh_bindings").deleteMany({ ownerId: { $in: ids } }),
      db.collection("chat_rate_limits").deleteMany({ key: { $regex: `^(${ids.join("|")}):` } }),
    ]);
    await client.close();
  }
});
