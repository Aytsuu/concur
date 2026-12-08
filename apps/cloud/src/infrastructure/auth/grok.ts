import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { ClientSession } from "mongodb";
import { getDatabase } from "@/infrastructure/database/mongodb";

export function grokRedirectUri() {
  const value = process.env.GROK_MCP_REDIRECT_URI;
  if (!value) throw new Error("GROK_MCP_REDIRECT_URI is required");
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.hash || url.search) throw new Error("GROK_MCP_REDIRECT_URI must be an exact HTTPS URL");
  return url.href;
}

export async function revokeGrokClient(ownerId: string, session: ClientSession) {
  const db = getDatabase();
  const binding = await db.collection<{ _id: string; clientId: string }>("grok_oauth_clients").findOne({ _id: ownerId }, { session });
  if (binding?.clientId) {
    const clientId = binding.clientId;
    await db.collection("oauthClient").deleteMany({ clientId }, { session });
    await db.collection("oauthClientResource").deleteMany({ clientId }, { session });
    await db.collection("oauthConsent").deleteMany({ clientId }, { session });
    await db.collection("oauthAccessToken").deleteMany({ clientId }, { session });
    await db.collection("oauthRefreshToken").deleteMany({ clientId }, { session });
  }
  await db.collection<{ _id: string }>("grok_oauth_clients").deleteOne({ _id: ownerId }, { session });
  await db.collection<{ _id: string }>("grok_mcp_bindings").deleteOne({ _id: ownerId }, { session });
  await db.collection<{ _id: string }>("grok_persistent_grants").deleteOne({ _id: ownerId }, { session });
  await db.collection("grok_refresh_bindings").deleteMany({ ownerId }, { session });
  await db.collection<{ _id: string }>("grok_authorization_epochs").deleteOne({ _id: ownerId }, { session });
}

export function newGrokCredentials() {
  const clientId = `concur_grok_${randomBytes(24).toString("base64url")}`;
  const clientSecret = randomBytes(32).toString("base64url");
  return { clientId, clientSecret, secretHash: createHash("sha256").update(clientSecret).digest("base64url") };
}
