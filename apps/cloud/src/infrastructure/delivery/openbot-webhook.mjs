import { createHmac } from "node:crypto";
import { Buffer } from "node:buffer";
import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { isPublicAddress, validateCallbackUrl, withDeadline } from "./webhook.mjs";

const relayHosts = new Set(["signal.openbot.run", "hooks.openbot.run"]);

export function validateOpenBotConfiguration(value, secret) {
  try {
    if (typeof value !== "string" || value.length > 2048 || typeof secret !== "string" || !/^whsec_(?:[A-Za-z0-9+/]{43}=|[A-Za-z0-9_-]{43})$/.test(secret)) throw new Error();
    const url = validateCallbackUrl(value);
    if (!relayHosts.has(url.hostname) || url.port || url.search || !/^\/v1\/webhooks\/[A-Za-z0-9_-]{1,128}$/.test(url.pathname)) throw new Error();
    return url;
  } catch { throw new Error("Invalid OpenBot routine configuration"); }
}

export function openBotHeaders(secret, deliveryId, timestamp, body) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,255}$/.test(deliveryId) || !/^\d+$/.test(timestamp)) throw new Error("Invalid OpenBot delivery");
  return {
    "X-OpenBot-Timestamp": timestamp,
    "X-OpenBot-Delivery-Id": deliveryId,
    "X-OpenBot-Signature": `sha256=${createHmac("sha256", secret).update(`${timestamp}.${deliveryId}.${body}`, "utf8").digest("hex")}`,
  };
}

// Pin public DNS addresses and never follow redirects, even on a trusted relay hostname.
export async function sendOpenBotWebhook({ url: value, secret }, deliveryId, body) {
  const url = validateOpenBotConfiguration(value, secret);
  if (Buffer.byteLength(body) > 60_000) throw new Error("OpenBot payload too large");
  const deadline = AbortSignal.timeout(10000);
  const addresses = await withDeadline(lookup(url.hostname, { all: true, verbatim: true }), deadline);
  if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) throw new Error("Invalid OpenBot destination");
  const headers = openBotHeaders(secret, deliveryId, String(Math.floor(Date.now() / 1000)), body);
  return await new Promise((resolve, reject) => {
    const req = request(url, {
      method: "POST", agent: false, signal: deadline,
      lookup: (_hostname, options, callback) => options.all ? callback(null, addresses) : callback(null, addresses[0].address, addresses[0].family),
      headers: { ...headers, "content-type": "application/json", "content-length": Buffer.byteLength(body) },
    }, (response) => {
      response.resume();
      response.on("error", reject);
      response.on("end", () => resolve({ status: response.statusCode || 0 }));
    });
    req.on("error", reject);
    req.end(body);
  });
}
