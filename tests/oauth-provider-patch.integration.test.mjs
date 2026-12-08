import assert from "node:assert/strict";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import test from "node:test";
import { pathToFileURL, URLSearchParams } from "node:url";

const require = createRequire(resolve("apps/cloud/package.json"));
const { MongoClient, ObjectId } = require("mongodb");
const load = (name) => import(pathToFileURL(require.resolve(name)).href);
const uri = process.env.OAUTH_PATCH_TEST_URI;

test("OAuth provider preserves the default and resource refresh limits while allowing persistent grants", { skip: !uri }, async (t) => {
  assert.ok(["localhost", "127.0.0.1"].includes(new URL(uri).hostname), "Use local MongoDB only");
  const [{ betterAuth }, { mongodbAdapter }, { mcp }, { jwt }] = await Promise.all([
    load("better-auth/minimal"), load("@better-auth/mongo-adapter"), load("@better-auth/mcp"), load("better-auth/plugins"),
  ]);
  const mongo = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await mongo.connect();
  const dbName = `concur_oauth_patch_test_${randomBytes(8).toString("hex")}`;
  assert.match(dbName, /^concur_oauth_patch_test_[a-f0-9]{16}$/);
  const db = mongo.db(dbName);
  const base = "http://localhost:39876";
  const resource = `${base}/mcp`;
  const redirect = "http://127.0.0.1:28417/mcp-auth";
  const secret = randomBytes(32).toString("base64url");

  async function check({ option, cap, expectedSeconds }) {
    const now = new Date();
    const userId = new ObjectId();
    const clientId = randomUUID();
    const sessionToken = randomBytes(32).toString("hex");
    const signature = createHmac("sha256", secret).update(sessionToken).digest("base64");
    const cookie = `better-auth.session_token=${encodeURIComponent(`${sessionToken}.${signature}`)}`;
    const oauth = mcp({
      resource, scopes: ["mcp:tools", "offline_access"], grantTypes: ["authorization_code", "refresh_token"],
      loginPage: "/login", consentPage: "/consent", refreshTokenReuseInterval: 0,
      ...(option === "persistent" ? { refreshTokenExpiresIn: null } : {}),
      ...(cap ? { resources: [{ identifier: resource, refreshTokenTtl: cap }] } : {}),
    });
    const auth = betterAuth({ secret, baseURL: base, database: mongodbAdapter(db, { client: mongo }), plugins: [jwt(), oauth] });
    await db.collection("user").insertOne({ _id: userId, name: "Test", email: `${userId}@example.test`, emailVerified: true, createdAt: now, updatedAt: now });
    await db.collection("session").insertOne({ userId, token: sessionToken, createdAt: now, updatedAt: now, expiresAt: new Date(now.getTime() + 86400000) });
    await db.collection("oauthClient").insertOne({ clientId, name: "Synthetic", redirectUris: [redirect], tokenEndpointAuthMethod: "none", grantTypes: ["authorization_code", "refresh_token"], responseTypes: ["code"], requirePKCE: true, disabled: false, createdAt: now, updatedAt: now });
    await db.collection("oauthClientResource").insertOne({ clientId, resourceId: resource, createdAt: now });
    const verifier = randomBytes(32).toString("base64url");
    const params = new URLSearchParams({ response_type: "code", client_id: clientId, redirect_uri: redirect, scope: "mcp:tools offline_access", state: randomUUID(), code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256", resource, prompt: "consent" });
    const request = (path, options = {}) => auth.handler(new globalThis.Request(new URL(path, base), options));
    const authorize = await request(`/api/auth/oauth2/authorize?${params}`, { headers: { cookie } });
    const body = authorize.status === 200 ? await authorize.json() : null;
    const target = new URL(body?.url ?? authorize.headers.get("location"), base);
    assert.equal(target.pathname, "/consent");
    const consent = await request("/api/auth/oauth2/consent", { method: "POST", headers: { cookie, origin: base, "content-type": "application/json" }, body: JSON.stringify({ accept: true, oauth_query: target.search.slice(1) }) });
    assert.equal(consent.status, 200, await consent.clone().text());
    const approval = await consent.json();
    const code = new URL(approval.redirectURI ?? approval.redirect_uri ?? approval.url).searchParams.get("code");
    const tokenResponse = await request("/api/auth/oauth2/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "authorization_code", client_id: clientId, code, redirect_uri: redirect, code_verifier: verifier, resource }) });
    assert.equal(tokenResponse.status, 200, await tokenResponse.clone().text());
    const tokens = await tokenResponse.json();
    assert.ok(tokens.refresh_token);
    const tokenHash = createHash("sha256").update(tokens.refresh_token).digest("base64url");
    const saved = await db.collection("oauthRefreshToken").findOne({ token: tokenHash, clientId });
    assert.ok(saved);
    if (expectedSeconds === null) assert.equal(saved.expiresAt, undefined);
    else {
      assert.ok(saved.expiresAt instanceof Date);
      assert.equal((saved.expiresAt.getTime() - saved.createdAt.getTime()) / 1000, expectedSeconds);
    }
    const refresh = (refreshToken) => request("/api/auth/oauth2/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", client_id: clientId, refresh_token: refreshToken, resource }) });
    if (option === "default") {
      await db.collection("oauthRefreshToken").updateOne({ token: tokenHash }, { $unset: { expiresAt: "" } });
      assert.ok((await refresh(tokens.refresh_token)).status >= 400, "Missing expiry must fail closed under the default policy");
    } else {
      await db.collection("oauthRefreshToken").updateOne({ token: tokenHash }, { $set: { createdAt: new Date("2020-01-01T00:00:00Z") } });
      const rotated = await refresh(tokens.refresh_token);
      assert.equal(rotated.status, 200, await rotated.clone().text());
      const rotatedToken = (await rotated.json()).refresh_token;
      assert.ok(rotatedToken && rotatedToken !== tokens.refresh_token);
      const rotatedHash = createHash("sha256").update(rotatedToken).digest("base64url");
      const rotatedRow = await db.collection("oauthRefreshToken").findOne({ token: rotatedHash, clientId });
      if (expectedSeconds === null) assert.equal(rotatedRow?.expiresAt, undefined);
      else {
        assert.equal((rotatedRow.expiresAt.getTime() - rotatedRow.createdAt.getTime()) / 1000, expectedSeconds);
        await db.collection("oauthRefreshToken").updateOne({ token: rotatedHash }, { $set: { expiresAt: new Date("2020-01-01T00:00:00Z") } });
        assert.ok((await refresh(rotatedToken)).status >= 400, "An expired resource-limited refresh token must fail");
      }
    }
    await db.collection("oauthResource").deleteMany({ identifier: resource });
  }

  try {
    await t.test("default refresh expiry remains 30 days", () => check({ option: "default", expectedSeconds: 30 * 86400 }));
    await t.test("persistent grants omit the expiry", () => check({ option: "persistent", expectedSeconds: null }));
    await t.test("a finite resource policy limits persistent grants", () => check({ option: "persistent", cap: 120, expectedSeconds: 120 }));
  } finally {
    // dbName is generated and validated above; no user database is removed.
    await db.dropDatabase();
    await mongo.close();
  }
});
