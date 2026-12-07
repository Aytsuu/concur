import { createCipheriv, createDecipheriv, createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";
import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { BlockList, isIP } from "node:net";

const blocked = new BlockList();
for (const [address, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
]) blocked.addSubnet(address, bits, "ipv4");
for (const [address, bits] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]]) blocked.addSubnet(address, bits, "ipv6");
const global6 = new BlockList();
global6.addSubnet("2000::", 3, "ipv6");

export function isPublicAddress(address) {
  const family = isIP(address);
  if (family === 4) return !blocked.check(address, "ipv4");
  if (family === 6) return global6.check(address, "ipv6") && !blocked.check(address, "ipv6");
  return false;
}

export function validateCallbackUrl(value) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.hash ||
      !url.hostname || isIP(url.hostname.replace(/^\[|\]$/g, "")) ||
      url.hostname === "localhost" || url.hostname.endsWith(".localhost") ||
      url.hostname.endsWith(".local")) throw new Error("Invalid callback URL");
  return url;
}

function encryptionKey() {
  const encoded = process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY || "";
  if (!/^[A-Za-z0-9+/]{43}=$/.test(encoded)) throw new Error("CONCUR_WEBHOOK_ENCRYPTION_KEY must be a base64-encoded 32-byte key");
  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32 || key.toString("base64") !== encoded) throw new Error("Invalid webhook encryption key");
  return key;
}

export function encryptSecret(secret) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const data = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return JSON.stringify({ v: 1, iv: iv.toString("base64"), data: data.toString("base64"), tag: cipher.getAuthTag().toString("base64") });
}

export function decryptSecret(value) {
  const encrypted = JSON.parse(value);
  if (encrypted.v !== 1) throw new Error("Unsupported encrypted secret version");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(encrypted.iv, "base64"));
  decipher.setAuthTag(Buffer.from(encrypted.tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(encrypted.data, "base64")), decipher.final()]).toString("utf8");
}

export function signBody(secret, eventId, timestamp, body) {
  const encoded = secret.startsWith("whsec_") ? secret.slice(6) : "";
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) throw new Error("Invalid webhook secret");
  const key = Buffer.from(encoded, "base64");
  if (key.length < 24 || key.length > 64 || key.toString("base64") !== encoded) throw new Error("Invalid webhook secret");
  return `v1,${createHmac("sha256", key).update(`${eventId}.${timestamp}.${body}`).digest("base64")}`;
}

export function signatureHeader(secret, previousSecret, eventId, timestamp, body) {
  const signatures = [signBody(secret, eventId, timestamp, body)];
  if (previousSecret && previousSecret !== secret) signatures.push(signBody(previousSecret, eventId, timestamp, body));
  return signatures.join(" ");
}

async function pinnedAddresses(url) {
  const addresses = await lookup(url.hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) throw new Error("Callback resolves to a non-public address");
  return addresses;
}

export async function withDeadline(promise, signal) {
  if (signal.aborted) throw new Error("Callback timeout");
  let rejectOnAbort;
  const aborted = new Promise((_, reject) => { rejectOnAbort = () => reject(new Error("Callback timeout")); });
  signal.addEventListener("abort", rejectOnAbort, { once: true });
  try { return await Promise.race([promise, aborted]); }
  finally { signal.removeEventListener("abort", rejectOnAbort); }
}

export async function sendWebhook(subscription, eventId, body) {
  const url = validateCallbackUrl(subscription.url);
  if (Buffer.byteLength(body) > 256 * 1024) throw new Error("Webhook payload too large");
  const deadline = AbortSignal.timeout(10000);
  const addresses = await withDeadline(pinnedAddresses(url), deadline);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = signatureHeader(subscription.secret, subscription.previousSecret, eventId, timestamp, body);
  return await new Promise((resolve, reject) => {
    const req = request(url, {
      method: "POST", agent: false, signal: deadline,
      lookup: (_hostname, options, callback) => options.all
        ? callback(null, addresses)
        : callback(null, addresses[0].address, addresses[0].family),
      headers: { "content-type": "application/json", "content-length": Buffer.byteLength(body), "webhook-id": eventId, "webhook-timestamp": timestamp, "webhook-signature": signature, "x-mcp-subscription-id": subscription.id },
    }, (response) => {
      const chunks = [];
      let size = 0;
      response.on("data", (chunk) => {
        size += chunk.length;
        if (size > 16384) response.destroy(new Error("Callback response too large"));
        else chunks.push(chunk);
      });
      response.on("error", reject);
      response.on("end", () => resolve({ status: response.statusCode || 0, body: Buffer.concat(chunks).toString("utf8") }));
    });
    req.on("error", reject);
    req.end(body);
  });
}

export async function verifyCallback(subscription) {
  const challenge = randomBytes(32).toString("base64url");
  const response = await sendWebhook(subscription, `verify_${randomUUID()}`, JSON.stringify({ type: "verification", challenge }));
  if (response.status < 200 || response.status >= 300) throw new Error("Callback verification failed");
  let echoed;
  try { echoed = JSON.parse(response.body).challenge; } catch { throw new Error("Callback verification failed"); }
  const actual = Buffer.from(typeof echoed === "string" ? echoed : "");
  const expected = Buffer.from(challenge);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new Error("Callback verification failed");
}
