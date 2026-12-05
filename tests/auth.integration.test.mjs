import assert from "node:assert/strict";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import test from "node:test";

const require = createRequire(resolve("apps/cloud/package.json"));
const { MongoClient, ObjectId } = require("mongodb");
const { AUTH_TEST_URL: url, AUTH_TEST_MONGODB_URI: uri, AUTH_TEST_DATABASE: databaseName, AUTH_TEST_SECRET: secret } = process.env;
const configured = [url, uri, databaseName, secret];
const enabled = configured.some(Boolean);
const clientId = process.env.AUTH_TEST_CLIENT_ID || "com.concur.desktop";

// Uses a dedicated local DB and synthetic OAuth configuration. No Google login is performed.
test("cloud Google-only authentication and desktop handoff", { skip: !enabled }, async (t) => {
  assert.ok(configured.every(Boolean), "Set AUTH_TEST_URL, AUTH_TEST_MONGODB_URI, AUTH_TEST_DATABASE, and AUTH_TEST_SECRET together");
  const base = new URL(url);
  const mongo = new URL(uri);
  assert.ok(["localhost", "127.0.0.1"].includes(base.hostname), "Test server must be local");
  assert.ok(["localhost", "127.0.0.1"].includes(mongo.hostname), "Test database must be local");
  assert.match(databaseName, /^concur_auth_test_[a-z0-9]+$/, "Use a dedicated auth test database");
  assert.ok(secret.length >= 32);

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await client.connect();
  const db = client.db(databaseName);
  // This database is reserved for the suite; reset only the localhost auth
  // limiter records between cases so security checks do not throttle each other.
  const limiterKeys = ["/sign-in/social", "/sign-in/email", "/sign-up/email", "/tauri/authorize", "/tauri/token", "/get-session", "/sign-out"]
    .flatMap((path) => ["127.0.0.1", "::1"].map((ip) => `${ip}|${path}`));
  const resetRateLimits = () => db.collection("rateLimit").deleteMany({ key: { $in: limiterKeys } });
  await resetRateLimits();
  t.afterEach(resetRateLimits);
  const userId = new ObjectId();
  const browserSessionId = new ObjectId();
  const browserToken = randomBytes(32).toString("hex");
  const signature = createHmac("sha256", secret).update(browserToken).digest("base64");
  const cookie = `better-auth.session_token=${encodeURIComponent(`${browserToken}.${signature}`)}`;
  const issuedCodes = [];
  const jsonHeaders = { origin: base.origin, "content-type": "application/json" };
  const endpoint = (path, options = {}) => fetch(new URL(`/api/auth${path}`, base), { redirect: "manual", ...options });
  const post = (path, payload, headers = {}) => endpoint(path, {
    method: "POST", headers: { ...jsonHeaders, ...headers }, body: JSON.stringify(payload),
  });
  const newAttempt = () => {
    const verifier = randomBytes(32).toString("base64url");
    return { verifier, state: randomBytes(24).toString("base64url"), challenge: createHash("sha256").update(verifier).digest("base64url") };
  };
  async function authorize(attempt) {
    const response = await post("/tauri/authorize", {
      client_id: clientId, state: attempt.state, code_challenge: attempt.challenge, code_challenge_method: "S256",
    }, { cookie });
    assert.equal(response.status, 200, `authorization failed: ${await response.clone().text()}`);
    const result = await response.json();
    assert.match(result.code, /^[A-Za-z0-9]{32}$/);
    issuedCodes.push(result.code);
    return result.code;
  }
  function exchange(attempt, code, changes = {}) {
    // Native clients send no Origin or browser cookies.
    return endpoint("/tauri/token", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ client_id: clientId, code, state: attempt.state, code_verifier: attempt.verifier, ...changes }),
    });
  }

  try {
    const now = new Date();
    await db.collection("user").insertOne({ _id: userId, name: "Concur Auth Test", email: `test-${userId}@example.test`, emailVerified: true, createdAt: now, updatedAt: now });
    await db.collection("session").insertOne({ _id: browserSessionId, userId, token: browserToken, createdAt: now, updatedAt: now, expiresAt: new Date(now.getTime() + 86400000) });

    await t.test("browser sessions refresh within the supported cookie lifetime", async () => {
      const response = await endpoint("/get-session", { headers: { cookie } });
      assert.equal(response.status, 200);
      assert.equal((await response.json()).user.name, "Concur Auth Test");
      const refreshed = await db.collection("session").findOne({ _id: browserSessionId });
      assert.ok(refreshed.expiresAt.getTime() > now.getTime() + 399 * 86400000);
      const cookieHeader = response.headers.get("set-cookie") || "";
      const maxAge = /max-age=(\d+)/i.exec(cookieHeader);
      assert.ok(maxAge, "Expected a refreshed persistent cookie");
      assert.ok(Number(maxAge[1]) > 0 && Number(maxAge[1]) <= 400 * 86400);
    });

    await t.test("Google is the only enabled sign-in method", async () => {
      const google = await post("/sign-in/social", { provider: "google", callbackURL: "/" });
      assert.equal(google.status, 200, await google.clone().text());
      const authorization = new URL((await google.json()).url);
      assert.equal(authorization.hostname, "accounts.google.com");
      assert.equal(authorization.searchParams.get("redirect_uri"), new URL("/api/auth/callback/google", base).href);
      for (const [path, body] of [
        ["/sign-in/social", { provider: "github", callbackURL: "/" }],
        ["/sign-in/email", { email: "fake@example.test", password: "fake-password" }],
        ["/sign-up/email", { name: "Test", email: "fake@example.test", password: "fake-password" }],
      ]) {
        const response = await post(path, body);
        assert.ok(response.status >= 400, `Unexpected success for ${path}`);
      }
    });

    await t.test("authorization requires a valid browser session and valid request", async () => {
      const attempt = newAttempt();
      const request = { client_id: clientId, state: attempt.state, code_challenge: attempt.challenge, code_challenge_method: "S256" };
      assert.equal((await post("/tauri/authorize", request)).status, 401);
      const invalidClient = await post("/tauri/authorize", { ...request, client_id: "not-allowed" }, { cookie });
      assert.ok(invalidClient.status >= 400);
      const invalidState = await post("/tauri/authorize", { ...request, state: "short" }, { cookie });
      assert.ok(invalidState.status >= 400);
      const invalidChallenge = await post("/tauri/authorize", { ...request, code_challenge: "bad" }, { cookie });
      assert.ok(invalidChallenge.status >= 400);
      const untrusted = await post("/tauri/authorize", request, { cookie, origin: "http://attacker.invalid" });
      assert.ok(untrusted.status === 403 || untrusted.status === 401, "Untrusted origins must not authorize a desktop session");
    });

    await t.test("malformed token requests do not consume a valid code", async () => {
      const attempt = newAttempt();
      const code = await authorize(attempt);
      const invalid = await exchange(attempt, code, { code_verifier: "short" });
      assert.ok(invalid.status >= 400);
      const valid = await exchange(attempt, code);
      assert.equal(valid.status, 200, await valid.clone().text());
    });

    await t.test("concurrent exchanges accept a code at most once", async () => {
      const attempt = newAttempt();
      const code = await authorize(attempt);
      const results = await Promise.all([exchange(attempt, code), exchange(attempt, code)]);
      assert.equal(results.filter((response) => response.status === 200).length, 1);
      assert.equal(results.filter((response) => response.status >= 400).length, 1);
    });

    await t.test("wrong state and wrong verifier reject and burn the handoff code", async () => {
      for (const scenario of ["state", "verifier"]) {
        const attempt = newAttempt();
        const code = await authorize(attempt);
        const changes = scenario === "state" ? { state: randomBytes(24).toString("base64url") } : { code_verifier: randomBytes(32).toString("base64url") };
        const bad = await exchange(attempt, code, changes);
        assert.ok(bad.status >= 400, `Unexpected success with wrong ${scenario}`);
        const replay = await exchange(attempt, code);
        assert.ok(replay.status >= 400, `Code was reusable after wrong ${scenario}`);
      }
    });

    await t.test("expired and replayed codes cannot create sessions", async () => {
      const attempt = newAttempt();
      const code = await authorize(attempt);
      const changed = await db.collection("verification").updateOne({ identifier: `tauri:${code}` }, { $set: { expiresAt: new Date(0) } });
      assert.equal(changed.matchedCount, 1, "Expected the issued code in the verification store");
      assert.ok((await exchange(attempt, code)).status >= 400);
      assert.ok((await exchange(attempt, code)).status >= 400);
    });

    await t.test("valid PKCE creates a separate session; logout revokes it", async () => {
      const attempt = newAttempt();
      const code = await authorize(attempt);
      const response = await exchange(attempt, code);
      assert.equal(response.status, 200, await response.clone().text());
      assert.match(response.headers.get("cache-control") ?? "", /no-store/i);
      const result = await response.json();
      assert.equal(result.protocol, 1);
      assert.equal(result.user.name, "Concur Auth Test");
      const token = response.headers.get("set-auth-token") || result.token;
      assert.ok(token);
      assert.ok((await exchange(attempt, code)).status >= 400, "A handoff code must be single use");
      const authHeaders = { authorization: `Bearer ${token}` };
      const session = await endpoint("/get-session", { headers: authHeaders });
      assert.equal((await session.json()).user.name, "Concur Auth Test");
      const signOut = await endpoint("/sign-out", { method: "POST", headers: { ...authHeaders, "content-type": "application/json" }, body: "{}" });
      assert.equal(signOut.status, 200);
      const after = await endpoint("/get-session", { headers: authHeaders });
      assert.equal(await after.json(), null);
    });

    await t.test("revoking the browser session cancels a pending handoff", async () => {
      const attempt = newAttempt();
      const code = await authorize(attempt);
      await db.collection("session").deleteOne({ _id: browserSessionId });
      assert.ok((await exchange(attempt, code)).status >= 400);
    });
  } finally {
    await db.collection("verification").deleteMany({ identifier: { $in: issuedCodes.map((code) => `tauri:${code}`) } });
    await db.collection("session").deleteMany({ userId });
    await db.collection("user").deleteOne({ _id: userId });
    await client.close();
  }
});
