import { lookup } from "node:dns/promises";
import { request } from "node:https";
import { Buffer } from "node:buffer";
import { isPublicAddress, validateCallbackUrl, withDeadline } from "./webhook.mjs";

export function validateGrokConfiguration(value, key) {
  if (typeof value !== "string" || value.length > 2048 || typeof key !== "string" || !/^[\x21-\x7e]{1,2048}$/.test(key)) throw new Error("Invalid Grok routine configuration");
  try { return validateCallbackUrl(value); } catch { throw new Error("Invalid Grok routine configuration"); }
}

// DNS is revalidated and pinned for every request; redirects are never followed.
export async function sendGrokWebhook({ url: value, key }, body) {
  const url = validateGrokConfiguration(value, key);
  if (Buffer.byteLength(body) > 256 * 1024) throw new Error("Routine payload too large");
  const deadline = AbortSignal.timeout(10000);
  const addresses = await withDeadline(lookup(url.hostname, { all: true, verbatim: true }), deadline);
  if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) throw new Error("Invalid routine destination");
  return await new Promise((resolve, reject) => {
    const req = request(url, {
      method: "POST", agent: false, signal: deadline,
      lookup: (_hostname, options, callback) => options.all ? callback(null, addresses) : callback(null, addresses[0].address, addresses[0].family),
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json", "content-length": Buffer.byteLength(body) },
    }, (response) => {
      response.resume();
      response.on("error", reject);
      response.on("end", () => resolve({ status: response.statusCode || 0 }));
    });
    req.on("error", reject);
    req.end(body);
  });
}
