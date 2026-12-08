import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import test from "node:test";
import { migrateOpenBotRefreshGrants } from "../apps/cloud/src/infrastructure/auth/openbot-refresh-migration.mjs";

const require = createRequire(resolve("apps/cloud/package.json"));
const { MongoClient, ObjectId } = require("mongodb");
const { OPENBOT_WORKER_TEST_URI: uri, OPENBOT_WORKER_TEST_DATABASE: databaseName } = process.env;
const clientId = "https://openbot.run/oauth/mcp-client.json";

test("only live OpenBot refresh grants become persistent, including replay tombstones", { skip: !uri && !databaseName }, async () => {
  assert.ok(uri && databaseName);
  assert.ok(["localhost", "127.0.0.1"].includes(new URL(uri).hostname));
  assert.match(databaseName, /^concur_openbot_worker_test_[a-z0-9]+$/);
  const mongo = new MongoClient(uri);
  await mongo.connect();
  const db = mongo.db(databaseName);
  const owner = new ObjectId().toHexString();
  const generation = randomUUID();
  const future = new Date(Date.now() + 60_000);
  const past = new Date(Date.now() - 60_000);
  const prefix = randomUUID();
  const ids = ["live", "used", "expired", "revoked", "wrong-generation"].map((name) => `${prefix}-${name}`);
  try {
    await db.collection("openbot_oauth_grants").insertOne({ _id: owner, generation, active: true });
    await db.collection("oauthConsent").insertOne({ userId: owner, clientId, scopes: ["mcp:tools"] });
    await db.collection("openbot_refresh_bindings").insertMany(ids.map((id, index) => ({
      _id: id, ownerId: owner, generation: index === 4 ? randomUUID() : generation,
      expiresAt: index === 2 ? past : future, ...(index === 1 ? { used: true } : {}),
    })));
    await db.collection("oauthRefreshToken").insertMany(ids.map((id, index) => ({
      token: id, userId: owner, clientId, expiresAt: index === 2 ? past : future,
      ...(index === 3 ? { revoked: new Date() } : {}),
    })));

    await migrateOpenBotRefreshGrants(db, mongo);
    await migrateOpenBotRefreshGrants(db, mongo);

    const bindings = await db.collection("openbot_refresh_bindings").find({ _id: { $in: ids } }).toArray();
    const tokens = await db.collection("oauthRefreshToken").find({ token: { $in: ids } }).toArray();
    const binding = (index) => bindings.find((row) => row._id === ids[index]);
    const token = (index) => tokens.find((row) => row.token === ids[index]);
    assert.equal(binding(0).expiresAt, undefined);
    assert.equal(token(0).expiresAt, undefined);
    assert.equal(binding(1).expiresAt, undefined, "used bindings remain available for replay detection");
    for (const index of [2, 3, 4]) {
      assert.ok(binding(index).expiresAt instanceof Date, "invalid grants must not be extended");
      assert.ok(token(index).expiresAt instanceof Date);
    }
  } finally {
    await Promise.all([
      db.collection("openbot_oauth_grants").deleteMany({ _id: owner }),
      db.collection("oauthConsent").deleteMany({ userId: owner, clientId }),
      db.collection("openbot_refresh_bindings").deleteMany({ _id: { $in: ids } }),
      db.collection("oauthRefreshToken").deleteMany({ token: { $in: ids } }),
    ]);
    await mongo.close();
  }
});
