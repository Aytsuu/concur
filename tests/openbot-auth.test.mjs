import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { validateTokenClaims, canExchangeCode, digestToken, forceConsent } from "../apps/cloud/src/infrastructure/auth/openbot-policy.mjs";

test("public OpenBot clients cannot bypass user consent", () => {
  assert.equal(forceConsent("none"), null);
  assert.equal(forceConsent("login none"), null);
  assert.equal(forceConsent(null), "consent");
  assert.equal(forceConsent("login"), "login consent");
  assert.equal(forceConsent("consent"), "consent");
});

test("authorization codes issued before disconnect cannot revive a grant", () => {
  const cutoff = new Date("2026-01-01T00:00:00.000Z");
  assert.equal(canExchangeCode({ revokedAt: cutoff }, cutoff), false);
  assert.equal(canExchangeCode({ revokedAt: cutoff }, new Date(cutoff.getTime() + 1)), true);
  assert.equal(canExchangeCode({ revokedAt: cutoff }, null), false);
  assert.equal(canExchangeCode(null, cutoff), true);
});

test("tokens must have the expected owner, public client and well-formed identifiers", () => {
  const claims = { sub: "owner", azp: "https://openbot.run/oauth/mcp-client.json", jti: "token-id", iat: 100, exp: 200 };
  assert.equal(validateTokenClaims(claims, "owner"), true);
  assert.equal(validateTokenClaims({ ...claims, sub: "another" }, "owner"), false);
  assert.equal(validateTokenClaims({ ...claims, azp: "other" }, "owner"), false);
  assert.equal(validateTokenClaims({ ...claims, jti: "" }, "owner"), false);
  assert.equal(validateTokenClaims({ ...claims, exp: 99 }, "owner"), false);
});

test("refresh bindings use a deterministic one-way digest", () => {
  const token = randomBytes(32).toString("base64url");
  assert.equal(digestToken(token), digestToken(token));
  assert.notEqual(digestToken(token), token);
  assert.notEqual(digestToken(token), digestToken(`${token}x`));
});
