import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import test from "node:test";
import { URLSearchParams } from "node:url";

const require = createRequire(resolve("apps/cloud/package.json"));
const { MongoClient, ObjectId } = require("mongodb");
const { OPENBOT_TEST_URL: url, OPENBOT_TEST_MONGODB_URI: uri, OPENBOT_TEST_DATABASE: databaseName, OPENBOT_TEST_SECRET: secret } = process.env;
const configured = [url, uri, databaseName, secret];
const clientId = "https://openbot.run/oauth/mcp-client.json";
const redirect = "http://127.0.0.1:28417/mcp-auth";

test("OpenBot OAuth lifecycle keeps grants scoped to the approving user", { skip: !configured.some(Boolean) }, async (t) => {
  assert.ok(configured.every(Boolean), "Set all OPENBOT_TEST_* variables together");
  const base = new URL(url);
  assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
  assert.ok(["localhost", "127.0.0.1"].includes(new URL(uri).hostname));
  assert.match(databaseName, /^concur_openbot_test_[a-z0-9]+$/);
  const resource = new URL("/mcp/openbot", base).href;
  const mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await mongo.connect();
  const db = mongo.db(databaseName);
  const userId = new ObjectId();
  const token = randomBytes(32).toString("hex");
  const signature = createHmac("sha256", secret).update(token).digest("base64");
  const cookie = `better-auth.session_token=${encodeURIComponent(`${token}.${signature}`)}`;
  const now = new Date();
  const request = (path, options = {}) => fetch(new URL(path, base), { redirect: "manual", ...options });
  try {
    await db.collection("user").insertOne({ _id: userId, name: "OpenBot test", email: `${userId}@example.test`, emailVerified: true, createdAt: now, updatedAt: now });
    await db.collection("session").insertOne({ _id: new ObjectId(), userId, token, createdAt: now, updatedAt: now, expiresAt: new Date(now.getTime() + 86400000) });
    await db.collection("oauthClient").insertOne({ clientId, name: "OpenBot", redirectUris: [redirect], tokenEndpointAuthMethod: "none", grantTypes: ["authorization_code", "refresh_token"], responseTypes: ["code"], requirePKCE: true, disabled: false, createdAt: now, updatedAt: now });
    await db.collection("oauthClientResource").insertOne({ clientId, resourceId: resource, createdAt: now });
    await t.test("discovery supports CIMD, public clients, PKCE and refresh", async () => {
      const protectedMetadata = await (await request("/.well-known/oauth-protected-resource/mcp/openbot")).json();
      assert.equal(protectedMetadata.resource, resource);
      assert.ok(protectedMetadata.scopes_supported.includes("mcp:tools"));
      const metadata = await (await request("/.well-known/oauth-authorization-server/api/openbot-auth")).json();
      assert.equal(metadata.client_id_metadata_document_supported, true);
      assert.equal(metadata.registration_endpoint, undefined);
      assert.ok(metadata.token_endpoint_auth_methods_supported.includes("none"));
      assert.ok(metadata.scopes_supported.includes("offline_access"));
    });
    const exchange = async (body) => request("/api/openbot-auth/oauth2/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
    async function authorizeGrant() {
      const verifier = randomBytes(32).toString("base64url");
      const params = new URLSearchParams({ response_type: "code", client_id: clientId, redirect_uri: redirect, scope: "mcp:tools offline_access", state: randomUUID(), code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256", resource });
      const silentParams = new URLSearchParams(params); silentParams.set("prompt", "none");
      assert.ok((await request(`/api/openbot-auth/oauth2/authorize?${silentParams}`, { headers: { cookie } })).status >= 400);
      const authorize = await request(`/api/openbot-auth/oauth2/authorize?${params}`, { headers: { cookie } });
      const target = new URL(authorize.status === 200 ? (await authorize.json()).url : authorize.headers.get("location"), base);
      assert.equal(target.pathname, "/auth/openbot/consent", `Authorization redirected to ${target.href}`);
      const consent = await request("/api/openbot-auth/oauth2/consent", { method: "POST", headers: { cookie, origin: base.origin, "content-type": "application/json" }, body: JSON.stringify({ accept: true, oauth_query: target.search.slice(1) }) });
      assert.equal(consent.status, 200, await consent.clone().text());
      const result = await consent.json();
      const code = new URL(result.redirectURI ?? result.redirect_uri ?? result.url).searchParams.get("code");
      assert.ok(code);
      const codeResponse = await exchange({ grant_type: "authorization_code", client_id: clientId, code, redirect_uri: redirect, code_verifier: verifier, resource });
      if (!codeResponse.ok) {
        const verification = await db.collection("verification").findOne({ identifier: createHash("sha256").update(code).digest("base64url") });
        const grant = await db.collection("openbot_oauth_grants").findOne({ _id: userId.toHexString() });
        assert.fail(`Code exchange failed: ${await codeResponse.text()}, code created ${verification?.createdAt?.toISOString()}, grant revoked ${grant?.revokedAt?.toISOString()}`);
      }
      return codeResponse.json();
    }
    const first = await authorizeGrant();
    assert.ok(first.access_token && first.refresh_token);
    const firstClaims = JSON.parse(Buffer.from(first.access_token.split(".")[1], "base64url").toString("utf8"));
    assert.equal(firstClaims.exp - firstClaims.iat, 3600, "access tokens retain their one-hour lifetime");
    const firstHash = createHash("sha256").update(first.refresh_token).digest("base64url");
    const initialBinding = await db.collection("openbot_refresh_bindings").findOne({ _id: firstHash });
    const initialProviderToken = await db.collection("oauthRefreshToken").findOne({ token: firstHash, clientId });
    assert.ok(initialBinding && initialProviderToken);
    assert.equal(initialBinding.expiresAt, undefined);
    assert.equal(initialProviderToken.expiresAt, undefined);
    // A token that has not been used for years remains valid until revoked.
    await db.collection("oauthRefreshToken").updateOne({ token: firstHash }, { $set: { createdAt: new Date("2020-01-01T00:00:00Z") } });
    const rpc = (accessToken) => request("/mcp/openbot", { method: "POST", headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json", accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-03-26" }, body: JSON.stringify({ jsonrpc: "2.0", id: randomUUID(), method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "test-openbot", version: "1" } } }) });
    const initialMcp = await rpc(first.access_token);
    assert.equal(initialMcp.status, 200, await initialMcp.clone().text());
    const call = (accessToken, name, args) => request("/mcp/openbot", { method: "POST", headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json", accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-03-26" }, body: JSON.stringify({ jsonrpc: "2.0", id: randomUUID(), method: "tools/call", params: { name, arguments: args } }) });
    const setup = await request("/api/chat/openbot", { method: "POST", headers: { authorization: `Bearer ${token}` } });
    assert.equal(setup.status, 200, await setup.clone().text());
    const { setupToken } = await setup.json();
    const registration = { setupToken, url: "https://signal.openbot.run/v1/webhooks/test", secret: `whsec_${Buffer.alloc(32).toString("base64")}` };
    const registered = await call(first.access_token, "register_openbot_routine", registration);
    assert.match(await registered.text(), /routine registered/i);
    assert.match(await (await call(first.access_token, "register_openbot_routine", registration)).text(), /Unable to register/);
    const originalConnection = await db.collection("openbot_connections").findOne({ _id: userId.toHexString() });
    assert.ok(originalConnection);
    const messageId = new ObjectId(); const foreignId = new ObjectId();
    await db.collection("chat_messages").insertMany([
      { _id: messageId, ownerId: userId.toHexString(), role: "user", author: "You", text: "hello", createdAt: new Date() },
      { _id: foreignId, ownerId: new ObjectId().toHexString(), role: "user", author: "You", text: "other", createdAt: new Date() },
    ]);
    const reply = { messageId: messageId.toHexString(), text: "Hello from OpenBot", idempotencyKey: randomUUID() };
    assert.match(await (await call(first.access_token, "send_reply", reply)).text(), /Hello from OpenBot/);
    assert.match(await (await call(first.access_token, "send_reply", { ...reply, messageId: foreignId.toHexString(), idempotencyKey: randomUUID() })).text(), /Unable to send reply/);
    assert.equal((await db.collection("chat_messages").findOne({ ownerId: userId.toHexString(), replyToId: messageId.toHexString() }))?.author, "OpenBot");
    await db.collection("chat_messages").deleteMany({ _id: { $in: [messageId, foreignId] } });
    const refreshed = await exchange({ grant_type: "refresh_token", client_id: clientId, refresh_token: first.refresh_token, resource });
    assert.equal(refreshed.status, 200, await refreshed.clone().text());
    const second = await refreshed.json();
    assert.notEqual(second.refresh_token, first.refresh_token);
    assert.equal((await rpc(second.access_token)).status, 200);
    assert.ok((await exchange({ grant_type: "refresh_token", client_id: clientId, refresh_token: first.refresh_token, resource })).status >= 400);
    assert.ok((await exchange({ grant_type: "refresh_token", client_id: clientId, refresh_token: second.refresh_token, resource })).status >= 400, "Replaying a spent refresh token must revoke its descendants");
    assert.ok((await rpc(first.access_token)).status >= 400);
    assert.ok((await rpc(second.access_token)).status >= 400);
    const third = await authorizeGrant();
    const reboundConnection = await db.collection("openbot_connections").findOne({ _id: userId.toHexString() });
    const reboundGrant = await db.collection("openbot_oauth_grants").findOne({ _id: userId.toHexString() });
    assert.equal(reboundConnection.encryptedUrl, originalConnection.encryptedUrl);
    assert.equal(reboundConnection.encryptedSecret, originalConnection.encryptedSecret);
    assert.equal(reboundConnection.authorizationGeneration, reboundGrant.generation);
    assert.notEqual(reboundConnection.generation, originalConnection.generation, "reauthorization must invalidate queued deliveries from the old grant");
    const revoke = (revokeToken) => request("/api/openbot-auth/oauth2/revoke", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: clientId, token: revokeToken }) });
    assert.equal((await revoke(third.refresh_token)).status, 200);
    assert.ok((await rpc(third.access_token)).status >= 400);
    const fourth = await authorizeGrant();
    assert.equal((await revoke(fourth.access_token)).status, 200);
    assert.ok((await rpc(fourth.access_token)).status >= 400);
    const fifth = await authorizeGrant();
    const disconnect = await request("/api/chat/openbot", { method: "DELETE", headers: { authorization: `Bearer ${token}` } });
    assert.equal(disconnect.status, 200, await disconnect.clone().text());
    const disconnectResult = await disconnect.json();
    assert.equal(disconnectResult.revoked, true);
    assert.equal(disconnectResult.remoteCleanup, "unavailable");
    assert.match(disconnectResult.instruction, /OpenBot/);
    assert.ok((await rpc(fifth.access_token)).status >= 400);
  } finally {
    const ownerId = userId.toHexString();
    await Promise.all([
      db.collection("user").deleteOne({ _id: userId }),
      db.collection("session").deleteMany({ userId }),
      db.collection("oauthClient").deleteMany({ clientId }),
      db.collection("oauthClientResource").deleteMany({ clientId }),
      db.collection("oauthConsent").deleteMany({ clientId, userId: { $in: [userId, ownerId] } }),
      db.collection("oauthRefreshToken").deleteMany({ clientId, userId: { $in: [userId, ownerId] } }),
      db.collection("openbot_oauth_grants").deleteMany({ _id: ownerId }),
      db.collection("openbot_access_bindings").deleteMany({ ownerId }),
      db.collection("openbot_refresh_bindings").deleteMany({ ownerId }),
      db.collection("openbot_connections").deleteMany({ _id: ownerId }),
      db.collection("openbot_setups").deleteMany({ _id: ownerId }),
      db.collection("chat_messages").deleteMany({ ownerId }),
    ]);
    await mongo.close();
  }
});
