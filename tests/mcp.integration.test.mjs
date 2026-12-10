import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash, createHmac, generateKeyPairSync, randomBytes, randomUUID, sign } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { URLSearchParams } from "node:url";
import test from "node:test";
import { encryptSecret } from "../apps/cloud/src/infrastructure/delivery/webhook.mjs";
import { createSimulatedAssistant } from "./helpers/simulated-assistant.mjs";

const require = createRequire(resolve("apps/cloud/package.json"));
const { MongoClient, ObjectId } = require("mongodb");
const { MCP_TEST_URL: url, MCP_TEST_MONGODB_URI: uri, MCP_TEST_DATABASE: databaseName, MCP_TEST_SECRET: secret, MCP_TEST_CLIENT_ID: clientId } = process.env;
const configured = [url, uri, databaseName, secret, clientId];

test("real OAuth authorization and MCP access", { skip: !configured.some(Boolean) }, async (t) => {
  assert.ok(configured.every(Boolean), "Set all MCP_TEST_* settings together");
  const base = new URL(url);
  assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
  assert.ok(["localhost", "127.0.0.1"].includes(new URL(uri).hostname));
  assert.match(databaseName, /^concur_auth_test_[a-z0-9]+$/);
  const resource = new URL("/mcp", base).href;
  const redirect = new URL("/test-oauth-callback", base).href;
  const mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await mongo.connect();
  const db = mongo.db(databaseName);
  const userId = new ObjectId();
  const sessionId = new ObjectId();
  const token = randomBytes(32).toString("hex");
  const signature = createHmac("sha256", secret).update(token).digest("base64");
  const cookie = `better-auth.session_token=${encodeURIComponent(`${token}.${signature}`)}`;
  const now = new Date();
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: "jwk" }), alg: "RS256", use: "sig", kid: "integration-test" };
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const assertion = (key = privateKey, clockOffset = 0, path = "/api/auth/oauth2/token") => {
    const issued = Math.floor(Date.now() / 1000) + clockOffset;
    const payload = `${encode({ alg: "RS256", typ: "JWT", kid: jwk.kid })}.${encode({ iss: clientId, sub: clientId, aud: new URL(path, base).href, iat: issued, nbf: issued, exp: issued + 120, jti: randomUUID() })}`;
    return `${payload}.${sign("RSA-SHA256", Buffer.from(payload), key).toString("base64url")}`;
  };
  const request = (path, options = {}) => fetch(new URL(path, base), { redirect: "manual", ...options });

  try {
    await db.collection("user").insertOne({ _id: userId, name: "MCP Test", email: `${userId}@example.test`, emailVerified: true, createdAt: now, updatedAt: now });
    await db.collection("session").insertOne({ _id: sessionId, userId, token, createdAt: now, updatedAt: now, expiresAt: new Date(now.getTime() + 86400000) });
    await db.collection("oauthClient").insertOne({
      clientId, name: "Synthetic MCP client", redirectUris: [redirect], tokenEndpointAuthMethod: "private_key_jwt", jwks: JSON.stringify({ keys: [jwk] }),
      grantTypes: ["authorization_code", "refresh_token"], responseTypes: ["code"], scopes: ["mcp:tools", "offline_access"],
      requirePKCE: true, disabled: false, createdAt: now, updatedAt: now,
    });
    await db.collection("oauthClientResource").insertOne({ clientId, resourceId: resource, createdAt: now });

    await t.test("protected MCP rejects unauthenticated access", async () => {
      const response = await request("/mcp", { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "test", version: "1" } } }) });
      assert.equal(response.status, 401, await response.clone().text());
    });

    const verifier = randomBytes(32).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const state = randomBytes(24).toString("base64url");
    const params = new URLSearchParams({ response_type: "code", client_id: clientId, redirect_uri: redirect, scope: "mcp:tools offline_access", state, code_challenge: challenge, code_challenge_method: "S256", resource });
    await t.test("unauthenticated requests preserve the OAuth context and respect prompt=none", async () => {
      const response = await request(`/api/auth/oauth2/authorize?${params}`);
      assert.ok([200, 302, 303].includes(response.status), `Authorization failed: ${response.status}`);
      const destination = response.status === 200 ? (await response.json()).url : response.headers.get("location");
      const login = new URL(destination, base);
      assert.equal(login.pathname, "/auth/mcp/login", "The user must authenticate before consent");
      assert.equal(login.searchParams.get("state"), state);
      assert.equal(login.searchParams.get("client_id"), clientId);
      assert.equal(login.searchParams.get("prompt"), "consent");
      const silentParams = new URLSearchParams(params);
      silentParams.set("prompt", "none");
      const silent = await request(`/api/auth/oauth2/authorize?${silentParams}`);
      assert.ok([200, 302, 303].includes(silent.status));
      const silentDestination = silent.status === 200 ? (await silent.json()).url : silent.headers.get("location");
      const silentCallback = new URL(silentDestination, base);
      assert.equal(silentCallback.origin + silentCallback.pathname, redirect);
      assert.equal(silentCallback.searchParams.get("error"), "login_required");
      assert.equal(silentCallback.searchParams.get("state"), state);
    });
    const authorization = await request(`/api/auth/oauth2/authorize?${params}`, { headers: { cookie } });
    assert.ok([200, 302, 303].includes(authorization.status), `Authorization failed: ${authorization.status} ${await authorization.clone().text()}`);
    const authorizationTarget = authorization.status === 200 ? (await authorization.json()).url : authorization.headers.get("location");
    const consentUrl = new URL(authorizationTarget, base);
    assert.equal(consentUrl.pathname, "/auth/mcp/consent");
    const consent = await request("/api/auth/oauth2/consent", {
      method: "POST", headers: { cookie, origin: base.origin, "content-type": "application/json" },
      body: JSON.stringify({ accept: true, oauth_query: consentUrl.search.slice(1) }),
    });
    assert.equal(consent.status, 200, `Consent failed: ${await consent.clone().text()}`);
    const result = await consent.json();
    const callback = new URL(result.redirectURI ?? result.redirect_uri ?? result.url);
    assert.equal(callback.searchParams.get("state"), state);
    const code = callback.searchParams.get("code");
    assert.ok(code);
    const exchangeParams = { grant_type: "authorization_code", client_id: clientId, code, redirect_uri: redirect, code_verifier: verifier, resource };
    const denied = await request("/api/auth/oauth2/token", {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(exchangeParams),
    });
    assert.equal(denied.status, 401, "The token endpoint must reject unsigned clients");
    const wrongKey = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey;
    const invalidSignature = await request("/api/auth/oauth2/token", {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ ...exchangeParams, client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer", client_assertion: assertion(wrongKey) }),
    });
    assert.ok(invalidSignature.status >= 400, "The token endpoint must reject an invalid client signature");
    for (const field of ["code", "client_assertion"]) {
      const duplicate = new URLSearchParams({ ...exchangeParams, client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer", client_assertion: assertion() });
      duplicate.append(field, field === "code" ? "another-code" : assertion());
      const rejected = await request("/api/auth/oauth2/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: duplicate });
      assert.ok(rejected.status >= 400, `Duplicate ${field} must be rejected`);
      if (field === "code") {
        const reversed = new URLSearchParams(duplicate);
        reversed.delete("code");
        reversed.append("code", "another-code");
        reversed.append("code", code);
        const reversedResult = await request("/api/auth/oauth2/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: reversed });
        assert.ok(reversedResult.status >= 400, "Duplicate codes must be rejected in both orders");
      }
    }
    const tooEarly = await request("/api/auth/oauth2/token", {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ ...exchangeParams, client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer", client_assertion: assertion(privateKey, 30) }),
    });
    assert.ok(tooEarly.status >= 400, "Assertions beyond the allowed clock skew must be rejected");
    const signedAssertion = assertion(privateKey, 2);
    const exchange = await request("/api/auth/oauth2/token", {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ ...exchangeParams, client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer", client_assertion: signedAssertion }),
    });
    assert.equal(exchange.status, 200, `A valid assertion two seconds ahead must be accepted: ${await exchange.clone().text()}`);
    const initialTokens = await exchange.json();
    const accessToken = initialTokens.access_token;
    assert.ok(accessToken);
    assert.ok(initialTokens.refresh_token, "An offline grant must issue a refresh token");
    const initialRefreshRecord = await db.collection("oauthRefreshToken").findOne({ token: createHash("sha256").update(initialTokens.refresh_token).digest("base64url") });
    assert.equal(initialRefreshRecord?.expiresAt ?? null, null, "Refresh authorization must not expire during inactivity");
    await t.test("Dot refresh requires the registered private key and rotates the token", async () => {
      const body = { grant_type: "refresh_token", client_id: clientId, refresh_token: initialTokens.refresh_token, resource };
      const unsigned = await request("/api/auth/oauth2/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
      assert.equal(unsigned.status, 401);
      const invalid = await request("/api/auth/oauth2/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ ...body, client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer", client_assertion: assertion(wrongKey) }) });
      assert.ok(invalid.status >= 400, "An invalid client assertion must not refresh the token");
      const signedBody = new URLSearchParams({ ...body, client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer", client_assertion: assertion() });
      signedBody.delete("client_id"); // The assertion itself can identify this confidential client.
      const refreshed = await request("/api/auth/oauth2/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: signedBody });
      assert.equal(refreshed.status, 200, await refreshed.clone().text());
      const tokens = await refreshed.json();
      assert.ok(tokens.access_token && tokens.refresh_token);
      assert.notEqual(tokens.refresh_token, initialTokens.refresh_token);
    });
    await t.test("Dot status distinguishes account approval from active message delivery", async () => {
      const status = async () => {
        const response = await request("/api/chat/connections", { headers: { authorization: `Bearer ${token}` } });
        assert.equal(response.status, 200);
        return (await response.json()).connections.find((connection) => connection.id === "dot").status;
      };
      assert.equal(await status(), "authorized", "OAuth consent alone must not claim message delivery is active");
      const otherUser = new ObjectId();
      const otherSession = new ObjectId();
      const otherToken = randomBytes(32).toString("hex");
      try {
        await db.collection("user").insertOne({ _id: otherUser, name: "Other", email: `${otherUser}@example.test`, emailVerified: true, createdAt: now, updatedAt: now });
        await db.collection("session").insertOne({ _id: otherSession, userId: otherUser, token: otherToken, createdAt: now, updatedAt: now, expiresAt: new Date(Date.now() + 86400000) });
        await db.collection("oauthConsent").insertOne({ userId: otherUser, clientId: "another-client", scopes: ["mcp:tools"], createdAt: now, updatedAt: now });
        const other = await request("/api/chat/connections", { headers: { authorization: `Bearer ${otherToken}` } });
        assert.equal(other.status, 200);
        assert.equal((await other.json()).connections.find((connection) => connection.id === "dot").status, "disconnected", "Another user or client must not authorize Dot");
      } finally {
        await db.collection("oauthConsent").deleteMany({ userId: otherUser });
        await db.collection("session").deleteOne({ _id: otherSession });
        await db.collection("user").deleteOne({ _id: otherUser });
        await db.collection("chat_rate_limits").deleteMany({ key: { $regex: `^${otherUser.toHexString()}:` } });
      }
      const id = `status-${randomUUID()}`;
      await db.collection("event_subscriptions").insertOne({
        _id: id, ownerId: userId.toHexString(), clientId, provider: "dot", eventName: "message.created",
        verifiedAt: new Date(), expiresAt: new Date(Date.now() + 60000), tokenIssuedAt: Math.floor(Date.now() / 1000),
      });
      assert.equal(await status(), "connected", "A verified subscription and consent must enable delivery");
      await db.collection("event_subscriptions").updateOne({ _id: id }, { $set: { clientId: "another-client" } });
      assert.equal(await status(), "authorized", "A different client must not claim the Dot connection");
      await db.collection("event_subscriptions").deleteOne({ _id: id });
    });
    const silentParams = new URLSearchParams(params);
    silentParams.set("prompt", "none");
    const silentAuthorized = await request(`/api/auth/oauth2/authorize?${silentParams}`, { headers: { cookie } });
    assert.ok([200, 302, 303].includes(silentAuthorized.status));
    const silentTarget = silentAuthorized.status === 200 ? (await silentAuthorized.json()).url : silentAuthorized.headers.get("location");
    const silentCallback = new URL(silentTarget, base);
    assert.equal(silentCallback.origin + silentCallback.pathname, redirect, "prompt=none must not force a consent page");
    assert.ok(silentCallback.searchParams.get("code"), "A valid existing session and consent can authorize silently");
    const secondAuthorization = await request(`/api/auth/oauth2/authorize?${params}`, { headers: { cookie } });
    assert.ok([200, 302, 303].includes(secondAuthorization.status), "A second authorization must succeed");
    const secondTarget = secondAuthorization.status === 200 ? (await secondAuthorization.json()).url : secondAuthorization.headers.get("location");
    let secondCallback = new URL(secondTarget, base);
    assert.equal(secondCallback.pathname, "/auth/mcp/consent", "Existing sessions must confirm each new assistant connection");
    if (secondCallback.pathname === "/auth/mcp/consent") {
      const secondConsent = await request("/api/auth/oauth2/consent", {
        method: "POST", headers: { cookie, origin: base.origin, "content-type": "application/json" },
        body: JSON.stringify({ accept: true, oauth_query: secondCallback.search.slice(1) }),
      });
      assert.equal(secondConsent.status, 200);
      const secondResult = await secondConsent.json();
      secondCallback = new URL(secondResult.redirectURI ?? secondResult.redirect_uri ?? secondResult.url);
    }
    const secondCode = secondCallback.searchParams.get("code");
    assert.ok(secondCode && secondCode !== code, "Replay must be tested with a fresh authorization code");
    const secondExchange = { ...exchangeParams, code: secondCode };
    const replay = await request("/api/auth/oauth2/token", {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ ...secondExchange, client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer", client_assertion: signedAssertion }),
    });
    assert.ok(replay.status >= 400, "An assertion cannot be replayed with a fresh authorization code");
    const freshAssertion = await request("/api/auth/oauth2/token", {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ ...secondExchange, client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer", client_assertion: assertion() }),
    });
    assert.equal(freshAssertion.status, 200, "A new assertion should redeem the second code");
    const rpc = (method, methodParams = {}, bearerToken = accessToken) => request("/mcp", {
      method: "POST", headers: { authorization: `Bearer ${bearerToken}`, "content-type": "application/json", accept: "application/json, text/event-stream", "mcp-protocol-version": "2026-07-28", "mcp-method": method, ...(methodParams.name ? { "mcp-name": methodParams.name } : {}) },
      body: JSON.stringify({ jsonrpc: "2.0", id: randomUUID(), method, params: { _meta: { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {} }, ...methodParams } }),
    });
    await t.test("authorized client discovers MCP tools and events", async () => {
      const response = await rpc("server/discover");
      assert.equal(response.status, 200, await response.clone().text());
      const text = await response.text();
      assert.match(text, /Concur/);
      assert.match(text, /events/);
      const events = await rpc("events/list");
      assert.equal(events.status, 200, await events.clone().text());
      assert.match(await events.text(), /message.created/);
      const tools = await rpc("tools/list");
      assert.equal(tools.status, 200, await tools.clone().text());
      const toolList = await tools.text();
      assert.match(toolList, /get_message/);
      assert.match(toolList, /send_reply/);
    });

    await t.test("authorized assistant reads a user message and replies once", async () => {
      const sent = await request("/api/chat/messages", {
        method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ text: "Hello from a user", clientMessageId: randomUUID() }),
      });
      assert.equal(sent.status, 200, await sent.clone().text());
      const messageId = (await sent.json()).message.id;
      const read = await rpc("tools/call", { name: "get_message", arguments: { messageId } });
      assert.equal(read.status, 200, await read.clone().text());
      assert.match(await read.text(), /Hello from a user/);
      const idempotencyKey = randomUUID();
      const replyArgs = { name: "send_reply", arguments: { messageId, text: "Hello from Dot", idempotencyKey } };
      for (let index = 0; index < 2; index++) {
        const reply = await rpc("tools/call", replyArgs);
        assert.equal(reply.status, 200, await reply.clone().text());
        assert.match(await reply.text(), /Hello from Dot/);
      }
      assert.equal(await db.collection("chat_messages").countDocuments({ ownerId: userId.toHexString(), role: "assistant", text: "Hello from Dot" }), 1);
      assert.equal(await db.collection("chat_outbox").countDocuments({ ownerId: userId.toHexString() }), 0, "Assistant replies must not trigger another assistant");
    });

    await t.test("simulated assistant receives a persisted event and replies through MCP", async () => {
      const previousKey = process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY;
      process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY = randomBytes(32).toString("base64");
      const ownerId = userId.toHexString();
      const subscriptionId = `test-${randomUUID()}`;
      const webhookSecret = `whsec_${randomBytes(32).toString("base64")}`;
      try {
        await db.collection("event_subscriptions").insertOne({
          _id: subscriptionId, ownerId, clientId, eventName: "message.created",
          callbackUrl: "https://example.com/callback", encryptedSecret: encryptSecret(webhookSecret),
          verifiedAt: new Date(), expiresAt: new Date(Date.now() + 60000),
        });
        const sent = await request("/api/chat/messages", {
          method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
          body: JSON.stringify({ text: "A message for the simulator", clientMessageId: randomUUID() }),
        });
        assert.equal(sent.status, 200, await sent.clone().text());
        const sentId = (await sent.json()).message.id;
        const assistant = createSimulatedAssistant({ db, rpc, subscriptionId, secret: webhookSecret });
        assert.equal(await assistant.deliverOne(), true);
        const delivery = await db.collection("chat_outbox").findOne({ ownerId, subscriptionId, messageId: sentId });
        assert.equal(delivery?.status, "delivered");
        const conversation = await request("/api/chat/messages", { headers: { authorization: `Bearer ${token}` } });
        assert.equal(conversation.status, 200);
        const messages = (await conversation.json()).messages;
        assert.ok(messages.some((message) => message.replyToId === sentId && message.text === "Simulated assistant: A message for the simulator"));
        assert.equal(await db.collection("chat_outbox").countDocuments({ ownerId }), 1, "Assistant replies must not trigger another event");
      } finally {
        if (previousKey === undefined) delete process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY;
        else process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY = previousKey;
      }
    });

    await t.test("disconnect revokes old credentials and permits a new consent", async () => {
      async function authorizeAgain() {
        const response = await request(`/api/auth/oauth2/authorize?${params}`, { headers: { cookie } });
        assert.ok([200, 302, 303].includes(response.status), `Authorization failed: ${response.status} ${await response.clone().text()}`);
        const destination = response.status === 200 ? (await response.json()).url : response.headers.get("location");
        let target = new URL(destination, base);
        if (target.pathname === "/auth/mcp/consent") {
          const accepted = await request("/api/auth/oauth2/consent", {
            method: "POST", headers: { cookie, origin: base.origin, "content-type": "application/json" },
            body: JSON.stringify({ accept: true, oauth_query: target.search.slice(1) }),
          });
          assert.equal(accepted.status, 200, await accepted.clone().text());
          const payload = await accepted.json();
          target = new URL(payload.redirectURI ?? payload.redirect_uri ?? payload.url);
        }
        const newCode = target.searchParams.get("code");
        assert.ok(newCode, "Expected a fresh authorization code");
        return newCode;
      }
      async function redeem(codeValue, grantType = "authorization_code") {
        return request("/api/auth/oauth2/token", {
          method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ ...exchangeParams, grant_type: grantType, code: codeValue, client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer", client_assertion: assertion() }),
        });
      }

      const staleCode = await authorizeAgain();
      const disconnect = await request("/api/chat/connections", { method: "DELETE", headers: { authorization: `Bearer ${token}` } });
      assert.equal(disconnect.status, 200, await disconnect.clone().text());
      const disconnectResult = await disconnect.json();
      assert.equal(disconnectResult.revoked, true);
      assert.equal(disconnectResult.remoteCleanup, "unavailable");
      assert.match(disconnectResult.instruction, /Dot/);
      const connections = await request("/api/chat/connections", { headers: { authorization: `Bearer ${token}` } });
      assert.equal((await connections.json()).connections.find((connection) => connection.id === "dot").status, "disconnected", "Revoked consent must not remain authorized");
      assert.equal((await rpc("server/discover")).status, 403, "Old MCP token must stop working after disconnect");
      assert.ok((await redeem(staleCode)).status >= 400, "Authorization codes issued before disconnect must be rejected");
      assert.ok((await redeem(staleCode, "refresh_token")).status >= 400, "Refresh-token grants must be disabled");

      const newCode = await authorizeAgain();
      const newExchange = await redeem(newCode);
      assert.equal(newExchange.status, 200, `Reconnection failed: ${await newExchange.clone().text()}`);
      const newTokens = await newExchange.json();
      const newAccessToken = newTokens.access_token;
      assert.ok(newAccessToken);
      assert.ok(newTokens.refresh_token);
      assert.equal((await rpc("server/discover", {}, newAccessToken)).status, 200, "Newly authorized token must work");
      assert.equal((await rpc("server/discover")).status, 403, "Old token must remain revoked after reconnect");
      assert.ok((await redeem(staleCode)).status >= 400, "A stale authorization code must remain unusable after reconnection");
      const refresh = async (refreshToken, key = privateKey) => request("/api/auth/oauth2/token", {
        method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ grant_type: "refresh_token", client_id: clientId, refresh_token: refreshToken, resource, client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer", client_assertion: assertion(key) }),
      });
      const rotated = await refresh(newTokens.refresh_token);
      assert.equal(rotated.status, 200, await rotated.clone().text());
      const rotatedTokens = await rotated.json();
      assert.ok(rotatedTokens.refresh_token && rotatedTokens.access_token);
      assert.ok((await refresh(newTokens.refresh_token, wrongKey)).status >= 400);
      assert.equal((await rpc("server/discover", {}, rotatedTokens.access_token)).status, 200, "An unauthenticated replay must not revoke access");
      assert.ok((await refresh(newTokens.refresh_token)).status >= 400);
      assert.equal((await rpc("server/discover", {}, newAccessToken)).status, 403, "A verified replay must revoke the earlier JWT");
      assert.equal((await rpc("server/discover", {}, rotatedTokens.access_token)).status, 403, "A verified replay must revoke descendant JWTs");
      assert.ok((await refresh(rotatedTokens.refresh_token)).status >= 400, "A verified replay must revoke descendant refresh tokens");

      const concurrentExchange = await redeem(await authorizeAgain());
      assert.equal(concurrentExchange.status, 200, await concurrentExchange.clone().text());
      const concurrentTokens = await concurrentExchange.json();
      const attempts = await Promise.all([refresh(concurrentTokens.refresh_token), refresh(concurrentTokens.refresh_token)]);
      assert.equal(attempts.filter((response) => response.ok).length, 1, "A refresh token may rotate only once");
      const winner = await attempts.find((response) => response.ok).json();
      assert.equal((await rpc("server/discover", {}, concurrentTokens.access_token)).status, 403, "Concurrent replay revokes the original access token");
      assert.equal((await rpc("server/discover", {}, winner.access_token)).status, 403, "Concurrent replay revokes the rotated access token");
      assert.ok((await refresh(winner.refresh_token)).status >= 400, "Concurrent replay revokes the rotated refresh token");

      const raceExchange = await redeem(await authorizeAgain());
      assert.equal(raceExchange.status, 200, await raceExchange.clone().text());
      const raceTokens = await raceExchange.json();
      const [raceRefresh, raceDisconnect] = await Promise.all([
        refresh(raceTokens.refresh_token),
        request("/api/chat/connections", { method: "DELETE", headers: { authorization: `Bearer ${token}` } }),
      ]);
      assert.equal(raceDisconnect.status, 200);
      const raceResult = raceRefresh.ok ? await raceRefresh.json() : null;
      assert.equal((await rpc("server/discover", {}, raceTokens.access_token)).status, 403);
      if (raceResult?.access_token) assert.equal((await rpc("server/discover", {}, raceResult.access_token)).status, 403, "Refresh racing disconnect must not restore access");
      if (raceResult?.refresh_token) assert.ok((await refresh(raceResult.refresh_token)).status >= 400, "Refresh racing disconnect must not restore the grant");

      const revoke = async (tokenValue, key = privateKey, includeClientId = true) => request("/api/auth/oauth2/revoke", {
        method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ token: tokenValue, ...(includeClientId ? { client_id: clientId } : {}), client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer", client_assertion: assertion(key, 0, "/api/auth/oauth2/revoke") }),
      });
      const otherOwner = new ObjectId();
      await db.collection("oauthConsent").insertOne({ userId: otherOwner, clientId, scopes: ["mcp:tools"], createdAt: now, updatedAt: now });
      try {
        for (const tokenType of ["refresh_token", "access_token"]) {
          const exchangeResult = await redeem(await authorizeAgain());
          assert.equal(exchangeResult.status, 200, await exchangeResult.clone().text());
          const issued = await exchangeResult.json();
          assert.ok((await revoke(issued[tokenType], wrongKey)).status >= 400);
          assert.equal((await rpc("server/discover", {}, issued.access_token)).status, 200, "An invalid assertion must not revoke the grant");
          const result = await revoke(issued[tokenType], privateKey, tokenType !== "access_token");
          assert.equal(result.status, 200, await result.clone().text());
          assert.equal((await rpc("server/discover", {}, issued.access_token)).status, 403, "Provider-side revocation must invalidate access");
          assert.ok((await refresh(issued.refresh_token)).status >= 400, "Provider-side revocation must invalidate refresh");
          assert.ok(await db.collection("oauthConsent").findOne({ userId: otherOwner, clientId }), "Revocation must preserve another user's grant");
        }
      } finally { await db.collection("oauthConsent").deleteMany({ userId: otherOwner, clientId }); }
    });
  } finally {
    await Promise.all([
      db.collection("user").deleteOne({ _id: userId }),
      db.collection("session").deleteOne({ _id: sessionId }),
      db.collection("oauthClient").deleteOne({ clientId }),
      db.collection("oauthClientResource").deleteMany({ clientId }),
      db.collection("oauthConsent").deleteMany({ clientId }),
      db.collection("oauthAccessToken").deleteMany({ clientId }),
      db.collection("oauthRefreshToken").deleteMany({ clientId }),
      db.collection("event_subscriptions").deleteMany({ clientId }),
      db.collection("chat_messages").deleteMany({ ownerId: userId.toHexString() }),
      db.collection("chat_outbox").deleteMany({ ownerId: userId.toHexString() }),
      db.collection("mcp_token_revocations").deleteMany({ _id: createHash("sha256").update(JSON.stringify([userId.toHexString(), clientId])).digest("hex") }),
    ]);
    await mongo.close();
  }
});
