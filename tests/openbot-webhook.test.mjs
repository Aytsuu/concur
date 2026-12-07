import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHmac } from "node:crypto";
import test from "node:test";
import { openBotHeaders, validateOpenBotConfiguration } from "../apps/cloud/src/infrastructure/delivery/openbot-webhook.mjs";

const url = "https://signal.openbot.run/v1/webhooks/abc123";
const secret = `whsec_${Buffer.alloc(32, 3).toString("base64")}`;

test("OpenBot routine destination is restricted to the official HTTPS webhook relay", () => {
  for (const bad of ["http://signal.openbot.run/v1/webhooks/x", "https://signal.openbot.run.evil.test/v1/webhooks/x", "https://signal.openbot.run/v1/slack/events", "https://signal.openbot.run:444/v1/webhooks/x", "https://signal.openbot.run/v1/webhooks/x?q=secret", "https://localhost/v1/webhooks/x"]) {
    assert.throws(() => validateOpenBotConfiguration(bad, secret), /Invalid OpenBot routine configuration/);
  }
  for (const bad of ["", "key\r\nInjected: yes", "whsec_short"]) assert.throws(() => validateOpenBotConfiguration(url, bad));
  assert.equal(validateOpenBotConfiguration(url, secret).href, url);
  assert.equal(validateOpenBotConfiguration(url, `whsec_${Buffer.alloc(32, 255).toString("base64url")}`).href, url);
});

test("OpenBot signature covers exact timestamp, stable delivery ID and body using UTF-8 secret", () => {
  const body = '{"type":"concur.message.created"}';
  const headers = openBotHeaders(secret, "evt_123", "1730000000", body);
  const expected = createHmac("sha256", secret).update(`1730000000.evt_123.${body}`).digest("hex");
  assert.equal(headers["X-OpenBot-Timestamp"], "1730000000");
  assert.equal(headers["X-OpenBot-Delivery-Id"], "evt_123");
  assert.equal(headers["X-OpenBot-Signature"], `sha256=${expected}`);
});
