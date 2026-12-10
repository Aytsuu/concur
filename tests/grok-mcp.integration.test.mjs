import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { URLSearchParams } from "node:url";
import test from "node:test";

const require = createRequire(resolve("apps/cloud/package.json"));
const { MongoClient, ObjectId } = require("mongodb");
const { GROK_TEST_URL: url, GROK_TEST_MONGODB_URI: uri, GROK_TEST_DATABASE: databaseName, GROK_TEST_SECRET: secret, GROK_TEST_REDIRECT_URI: redirect } = process.env;
const configured = [url, uri, databaseName, secret, redirect];

// Uses a separate local server and synthetic users; no provider requests are made.
test("Grok OAuth and MCP are bound to the approving Concur user", { skip: !configured.some(Boolean) }, async (t) => {
  assert.ok(configured.every(Boolean), "Set GROK_TEST_URL, GROK_TEST_MONGODB_URI, GROK_TEST_DATABASE, GROK_TEST_SECRET and GROK_TEST_REDIRECT_URI");
  const base = new URL(url);
  assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
  assert.ok(["localhost", "127.0.0.1"].includes(new URL(uri).hostname));
  assert.match(databaseName, /^concur_grok_test_[a-z0-9]+$/);
  const mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await mongo.connect();
  const db = mongo.db(databaseName);
  const users = [new ObjectId(), new ObjectId()];
  const sessions = users.map(() => new ObjectId());
  const tokens = users.map(() => randomBytes(32).toString("hex"));
  const cookie = (token) => `better-auth.session_token=${encodeURIComponent(`${token}.${createHmac("sha256", secret).update(token).digest("base64")}`)}`;
  const request = (path, options = {}) => fetch(new URL(path, base), { redirect: "manual", ...options });
  const browserHeaders = (index) => ({ cookie: cookie(tokens[index]), origin: base.origin, "content-type": "application/json" });
  const desktopHeaders = (index) => ({ authorization: `Bearer ${tokens[index]}`, "content-type": "application/json" });
  const resource = new URL("/mcp/grok", base).href;
  const now = new Date();
  let clientId;

  try {
    for (const [index, id] of users.entries()) {
      await db.collection("user").insertOne({ _id: id, name: "Grok OAuth test", email: `${id}@example.test`, emailVerified: true, createdAt: now, updatedAt: now });
      await db.collection("session").insertOne({ _id: sessions[index], userId: id, token: tokens[index], createdAt: now, updatedAt: now, expiresAt: new Date(Date.now() + 86400000) });
    }
    const saved = await request("/api/chat/grok", { method: "PUT", headers: desktopHeaders(0), body: JSON.stringify({ url: "https://example.com/routine", key: "synthetic-key" }) });
    assert.equal(saved.status, 200, `Grok setup failed: ${await saved.clone().text()}`);
    const registration = await request("/api/chat/grok/oauth-client", { method: "POST", headers: desktopHeaders(0), body: JSON.stringify({ replace: false }) });
    assert.equal(registration.status, 200, `OAuth registration failed: ${await registration.clone().text()}`);
    const credentials = await registration.json();
    ({ clientId } = credentials);
    assert.ok(clientId && credentials.clientSecret);
    assert.equal(credentials.serverUrl, resource);
    const duplicateRegistration = await request("/api/chat/grok/oauth-client", { method: "POST", headers: desktopHeaders(0), body: JSON.stringify({ replace: false }) });
    assert.equal(duplicateRegistration.status, 409, "Reconnecting must not replace an existing connector");

    const verifier = randomBytes(32).toString("base64url");
    const params = new URLSearchParams({ response_type: "code", client_id: clientId, redirect_uri: redirect, scope: "mcp:tools offline_access", state: randomUUID(), code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256", resource });
    const authorize = async (index) => {
      const response = await request(`/api/grok-auth/oauth2/authorize?${params}`, { headers: { cookie: cookie(tokens[index]) } });
      const target = response.status === 200 ? (await response.json()).url : response.headers.get("location");
      return { response, target: target ? new URL(target, base) : null };
    };
    await t.test("a different user cannot approve or use another user's Grok client", async () => {
      const result = await authorize(1);
      assert.ok(result.response.status >= 400 || (result.target && result.target.pathname !== "/auth/grok/consent") || result.target?.searchParams.has("error"), "Another user must not approve this client");
      assert.equal(await db.collection("grok_mcp_bindings").countDocuments({ _id: users[1].toHexString() }), 0);
    });
    const auth = await authorize(0);
    assert.equal(auth.target?.pathname, "/auth/grok/consent", `Expected explicit approval, got ${auth.response.status}`);
    const consent = await request("/api/grok-auth/oauth2/consent", { method: "POST", headers: browserHeaders(0), body: JSON.stringify({ accept: true, oauth_query: auth.target.search.slice(1) }) });
    assert.equal(consent.status, 200, `Consent failed: ${await consent.clone().text()}`);
    const consentResult = await consent.json();
    const callback = new URL(consentResult.redirectURI ?? consentResult.redirect_uri ?? consentResult.url);
    assert.equal(callback.searchParams.get("state"), params.get("state"));
    const code = callback.searchParams.get("code");
    assert.ok(code);
    const basic = Buffer.from(`${clientId}:${credentials.clientSecret}`).toString("base64");
    const tokenResponse = await request("/api/grok-auth/oauth2/token", {
      method: "POST", headers: { authorization: `Basic ${basic}`, "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirect, code_verifier: verifier, resource }),
    });
    assert.equal(tokenResponse.status, 200, `Token exchange failed: ${await tokenResponse.clone().text()}`);
    const initialTokens = await tokenResponse.json();
    const accessToken = initialTokens.access_token;
    assert.ok(accessToken);
    assert.ok(initialTokens.refresh_token, "Grok must receive a refresh token when it requests offline access");
    const rpc = (method, methodParams = {}, token = accessToken) => request("/mcp/grok", {
      method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json", accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-03-26" },
      body: JSON.stringify({ jsonrpc: "2.0", id: randomUUID(), method, params: methodParams }),
    });
    await t.test("Grok uses standard Streamable HTTP and can reply only within its owner's conversation", async () => {
      const init = await rpc("initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "synthetic-grok", version: "1" } });
      assert.equal(init.status, 200, `MCP initialization failed: ${await init.clone().text()}`);
      const sent = await request("/api/chat/messages", { method: "POST", headers: desktopHeaders(0), body: JSON.stringify({ text: "Hello Grok", clientMessageId: randomUUID() }) });
      assert.equal(sent.status, 200);
      const messageId = (await sent.json()).message.id;
      const reply = await rpc("tools/call", { name: "send_reply", arguments: { messageId, text: "Hello from Grok", idempotencyKey: randomUUID() } });
      assert.equal(reply.status, 200, await reply.clone().text());
      const output = await reply.text();
      assert.match(output, /Hello from Grok/);
      const savedReply = await db.collection("chat_messages").findOne({ ownerId: users[0].toHexString(), role: "assistant", replyToId: messageId });
      assert.equal(savedReply?.author, "Grok Bot");
    });
    await t.test("Grok can refresh without replacing its connector or routine", async () => {
      const refresh = (secretValue, token) => request("/api/grok-auth/oauth2/token", { method: "POST", headers: { authorization: `Basic ${Buffer.from(`${clientId}:${secretValue}`).toString("base64")}`, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: token, resource }) });
      const stored = await db.collection("oauthRefreshToken").findOne({ clientId });
      assert.ok(stored && stored.expiresAt == null, "Persistent refresh grants must have no expiry timestamp");
      await db.collection("oauthRefreshToken").updateOne({ _id: stored._id }, { $set: { createdAt: new Date(Date.now() - 400 * 86400000) } });
      await db.collection("grok_mcp_bindings").updateOne({ _id: users[0].toHexString() }, { $set: { expiresAt: new Date(0) } });
      const state = await request("/api/chat/grok", { headers: desktopHeaders(0) });
      assert.equal((await state.json()).replyAuthorized, true, "Saved refresh grant must keep routine authorized when access token expires");
      assert.ok((await refresh("incorrect-secret", initialTokens.refresh_token)).status >= 400);
      const reducedScope = await request("/api/grok-auth/oauth2/token", { method: "POST", headers: { authorization: `Basic ${basic}`, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: initialTokens.refresh_token, resource, scope: "offline_access" }) });
      assert.ok(reducedScope.status >= 400, "Refresh cannot retain a delivery grant without reply scope");
      const response = await refresh(credentials.clientSecret, initialTokens.refresh_token);
      assert.equal(response.status, 200, `Refresh failed: ${await response.clone().text()}`);
      const rotated = await response.json();
      assert.ok(rotated.access_token && rotated.refresh_token);
      assert.notEqual(rotated.refresh_token, initialTokens.refresh_token);
      const nextResponse = await refresh(credentials.clientSecret, rotated.refresh_token);
      assert.equal(nextResponse.status, 200, `Second refresh failed: ${await nextResponse.clone().text()}`);
      const next = await nextResponse.json();
      assert.ok((await rpc("initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "synthetic-grok", version: "1" } }, rotated.access_token)).status >= 400, "Only the currently bound access token remains valid even when issued in the same second");
      const attempts = await Promise.all([refresh(credentials.clientSecret, next.refresh_token), refresh(credentials.clientSecret, next.refresh_token)]);
      assert.ok(attempts.some((attempt) => attempt.status >= 400), "Concurrent use of one refresh token must reject a replay");
      assert.ok((await refresh(credentials.clientSecret, next.refresh_token)).status >= 400, "Replay must revoke the token family");
      assert.equal(await db.collection("grok_persistent_grants").countDocuments({ _id: users[0].toHexString() }), 0);
      assert.equal(await db.collection("grok_mcp_bindings").countDocuments({ _id: users[0].toHexString() }), 0, "Replay must invalidate issued access tokens");
      assert.equal(await db.collection("grok_connections").countDocuments({ _id: users[0].toHexString() }), 1, "Replay must retain the routine");
      assert.equal(await db.collection("grok_oauth_clients").countDocuments({ _id: users[0].toHexString() }), 1, "Replay must retain the existing connector");
    });
    await t.test("disconnect revokes the issued Grok access token", async () => {
      const response = await request("/api/chat/grok", { method: "DELETE", headers: desktopHeaders(0) });
      assert.equal(response.status, 200);
      const disconnectResult = await response.json();
      assert.equal(disconnectResult.revoked, true);
      assert.equal(disconnectResult.remoteCleanup, "unavailable");
      assert.match(disconnectResult.instruction, /Grok Bot/);
      const after = await rpc("tools/list");
      assert.ok(after.status >= 400, "A revoked Grok token must not remain usable");
    });
  } finally {
    const ids = users.map((user) => user.toHexString());
    await Promise.all([
      db.collection("user").deleteMany({ _id: { $in: users } }),
      db.collection("session").deleteMany({ _id: { $in: sessions } }),
      db.collection("grok_connections").deleteMany({ _id: { $in: ids } }),
      db.collection("grok_mcp_bindings").deleteMany({ _id: { $in: ids } }),
      db.collection("grok_persistent_grants").deleteMany({ _id: { $in: ids } }),
      db.collection("grok_authorization_epochs").deleteMany({ _id: { $in: ids } }),
      db.collection("grok_refresh_bindings").deleteMany({ ownerId: { $in: ids } }),
      db.collection("oauthRefreshToken").deleteMany({ clientId }),
      db.collection("oauthClient").deleteMany({ clientId }),
      db.collection("oauthConsent").deleteMany({ clientId }),
      db.collection("oauthClientResource").deleteMany({ clientId }),
      db.collection("chat_messages").deleteMany({ ownerId: { $in: ids } }),
      db.collection("chat_outbox").deleteMany({ ownerId: { $in: ids } }),
    ]);
    await mongo.close();
  }
});
