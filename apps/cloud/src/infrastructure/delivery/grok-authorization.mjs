import { createHash } from "node:crypto";
import { ObjectId } from "mongodb";

export async function grokAuthorized(db, ownerId, generation, now = new Date(), session) {
  const options = session ? { session } : undefined;
  const binding = await db.collection("grok_mcp_bindings").findOne({ _id: ownerId, generation, expiresAt: { $gt: now } }, options);
  if (!binding || typeof binding.clientId !== "string" || !Number.isInteger(binding.tokenIssuedAt)) {
    const grant = await db.collection("grok_persistent_grants").findOne({ _id: ownerId, generation }, options);
    if (!grant || typeof grant.clientId !== "string") return false;
    const client = await db.collection("grok_oauth_clients").findOne({ _id: ownerId, generation, clientId: grant.clientId }, options);
    if (!client) return false;
    const ids = ObjectId.isValid(ownerId) && /^[a-f\d]{24}$/i.test(ownerId) ? [ownerId, new ObjectId(ownerId)] : [ownerId];
    return Boolean(await db.collection("oauthConsent").findOne({ userId: { $in: ids }, clientId: grant.clientId, scopes: "mcp:tools" }, options));
  }
  const id = createHash("sha256").update(JSON.stringify([ownerId, binding.clientId])).digest("hex");
  const revoked = await db.collection("mcp_token_revocations").findOne({ _id: id }, options);
  if (revoked && binding.tokenIssuedAt <= revoked.revokedThrough) return false;
  const ids = ObjectId.isValid(ownerId) && /^[a-f\d]{24}$/i.test(ownerId) ? [ownerId, new ObjectId(ownerId)] : [ownerId];
  return Boolean(await db.collection("oauthConsent").findOne({ userId: { $in: ids }, clientId: binding.clientId, scopes: "mcp:tools" }, options));
}
