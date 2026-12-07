import { getDatabase, getMongoClient } from "@/infrastructure/database/mongodb";
import { newGrokCredentials, grokRedirectUri, revokeGrokClient } from "@/infrastructure/auth/grok";
import { failure, json, ownerFor, rateAllowed } from "@/infrastructure/chat/http";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const owner = await ownerFor(request); if (!owner) return json({ error: "Unauthorized" }, 401);
    if (!await rateAllowed(owner, "write")) return json({ error: "Too many requests" }, 429);
    const origin = new URL(process.env.BETTER_AUTH_URL || "");
    if (process.env.MCP_AUTH_ENABLED !== "true" || (origin.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname)))) return json({ error: "A public HTTPS cloud address is required" }, 503);
    const redirect = grokRedirectUri();
    const db = getDatabase(); const creds = newGrokCredentials(); const now = new Date(); const resource = `${origin.origin}/mcp/grok`;
    const session = getMongoClient().startSession();
    try {
      await session.withTransaction(async () => {
        const connection = await db.collection<{ _id: string; generation: string }>("grok_connections").findOne({ _id: owner }, { session });
        if (!connection) throw new Error("GROK_NOT_CONFIGURED");
        await revokeGrokClient(owner, session);
        await db.collection("oauthClient").insertOne({ clientId: creds.clientId, clientSecret: creds.secretHash, name: "Grok Bot", redirectUris: [redirect], tokenEndpointAuthMethod: "client_secret_basic", grantTypes: ["authorization_code"], responseTypes: ["code"], scopes: ["openid", "profile", "mcp:tools"], requirePKCE: true, disabled: false, createdAt: now, updatedAt: now }, { session });
        await db.collection("oauthClientResource").insertOne({ clientId: creds.clientId, resourceId: resource, createdAt: now }, { session });
        await db.collection<{ _id: string; clientId: string; generation: string }>("grok_oauth_clients").insertOne({ _id: owner, clientId: creds.clientId, generation: connection.generation }, { session });
      });
    } finally { await session.endSession(); }
    return json({ clientId: creds.clientId, clientSecret: creds.clientSecret, serverUrl: resource });
  } catch (error) { if (error instanceof Error && error.message === "GROK_NOT_CONFIGURED") return json({ error: "Configure a Grok routine first" }, 400); return failure(error); }
}
