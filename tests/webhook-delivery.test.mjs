/* global AbortController */
import assert from "node:assert/strict";
import { createHmac, randomBytes } from "node:crypto";
import test from "node:test";
import { processOne } from "../apps/cloud/src/infrastructure/delivery/delivery.mjs";
import { decryptSecret, encryptSecret, isPublicAddress, signBody, signatureHeader, validateCallbackUrl, withDeadline } from "../apps/cloud/src/infrastructure/delivery/webhook.mjs";

test("callback destinations reject unsafe URLs and non-public addresses", () => {
  for (const url of ["http://example.com", "https://user@example.com", "https://localhost/a", "https://127.0.0.1", "https://example.com/#fragment"]) {
    assert.throws(() => validateCallbackUrl(url));
  }
  assert.equal(validateCallbackUrl("https://example.com/hook").hostname, "example.com");
  for (const ip of ["127.0.0.1", "10.1.2.3", "100.64.1.1", "169.254.169.254", "192.0.2.1", "::1", "::ffff:127.0.0.1", "fc00::1", "fe80::1", "2001:db8::1", "2002:7f00:1::"]) assert.equal(isPublicAddress(ip), false, ip);
  assert.equal(isPublicAddress("8.8.8.8"), true);
  assert.equal(isPublicAddress("2606:4700:4700::1111"), true);
});

test("secrets are encrypted with authentication and a random nonce", () => {
  process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  const first = encryptSecret("whsec_secret");
  const second = encryptSecret("whsec_secret");
  assert.notEqual(first, second);
  assert.equal(decryptSecret(first), "whsec_secret");
  const fields = JSON.parse(first);
  fields.tag = randomBytes(16).toString("base64");
  assert.throws(() => decryptSecret(JSON.stringify(fields)));
});

test("signing uses the exact Standard Webhooks bytes", () => {
  const key = randomBytes(32);
  const body = '{"hello":"world"}';
  const signature = signBody(`whsec_${key.toString("base64")}`, "evt_1", "100", body);
  const expected = createHmac("sha256", key).update(`evt_1.100.${body}`).digest("base64");
  assert.equal(signature, `v1,${expected}`);
  assert.throws(() => signBody("whsec_invalid", "evt_1", "100", body));
});

test("deadline terminates operations that do not finish", async () => {
  const controller = new AbortController();
  const result = withDeadline(new Promise(() => {}), controller.signal);
  controller.abort();
  await assert.rejects(result, /timeout/);
});

test("rotation signs with both keys and uses the exact same payload", () => {
  const first = `whsec_${randomBytes(32).toString("base64")}`;
  const previous = `whsec_${randomBytes(32).toString("base64")}`;
  const body = '{"message":"hello"}';
  assert.equal(signatureHeader(first, previous, "evt_1", "100", body), `${signBody(first, "evt_1", "100", body)} ${signBody(previous, "evt_1", "100", body)}`);
  assert.equal(signatureHeader(first, undefined, "evt_1", "100", body), signBody(first, "evt_1", "100", body));
});

test("410 and 413 fail permanently while rotation window controls prior key", async () => {
  process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  const now = new Date();
  const current = `whsec_${randomBytes(32).toString("base64")}`;
  const old = `whsec_${randomBytes(32).toString("base64")}`;
  for (const [status, active] of [[410, true], [413, false]]) {
    let state = "pending";
    const outbox = { findOneAndUpdate: async () => state === "pending" ? { _id: "event", ownerId: "owner", subscriptionId: "sub", messageId: "507f1f77bcf86cd799439011", attempts: 1 } : null, updateOne: async (_query, update) => { state = update.$set.status; } };
    const subscription = { _id: "sub", callbackUrl: "https://example.com", clientId: "client", encryptedSecret: encryptSecret(current), previousEncryptedSecret: encryptSecret(old), previousSecretExpiresAt: new Date(now.getTime() + (active ? 1000 : -1000)) };
    const db = { collection: (name) => name === "chat_outbox" ? outbox : { findOne: async () => name === "event_subscriptions" ? subscription : name === "oauthConsent" ? {} : { createdAt: now, text: "hello" } } };
    let calls = 0;
    const send = async (value) => { calls++; assert.equal(value.previousSecret, active ? old : undefined); return { status, body: "" }; };
    assert.equal(await processOne(db, { now, send }), true);
    assert.equal(state, "failed");
    assert.equal(await processOne(db, { now, send }), false);
    assert.equal(calls, 1);
  }
});
