import { getDatabase, getMongoClient } from "@/infrastructure/database/mongodb";
import { newGrokCredentials, grokRedirectUri, revokeGrokClient } from "@/infrastructure/auth/grok";
import { failure, json, ownerFor, rateAllowed, readLimitedBody } from "@/infrastructure/chat/http";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const owner = await ownerFor(request); if (!owner) return json({ error: "Unauthorized" }, 401);
    if (!await rateAllowed(owner, "write")) return json({ error: "Too many requests" }, 429);
    let replace = false;
    if (request.body) {
      const body = await readLimitedBody(request, 1024);
      if (body === null) return json({ error: "Request too large" }, 413);
      const trimmed = body.trim();
      if (trimmed) {
        if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return json({ error: "Invalid content type" }, 415);
        let input: unknown;
        try { input = JSON.parse(trimmed); } catch { return json({ error: "Invalid request" }, 400); }
        if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some((key) => key !== "replace") || typeof (input as { replace?: unknown }).replace !== "boolean") return json({ error: "Invalid request" }, 400);
        replace = (input as { replace: boolean }).replace;
      }
    }
    const origin = new URL(process.env.BETTER_AUTH_URL || "");
    if (process.env.MCP_AUTH_ENABLED !== "true" || (origin.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname)))) return json({ error: "A public HTTPS cloud address is required" }, 503);
    const redirect = grokRedirectUri();
    const db = getDatabase(); const creds = newGrokCredentials(); const now = new Date(); const resource = `${origin.origin}/mcp/grok`;
    const session = getMongoClient().startSession();
    try {
      await session.withTransaction(async () => {
        const connection = await db.collection<{ _id: string; generation: string }>("grok_connections").findOne({ _id: owner }, { session });
        if (!connection) throw new Error("GROK_NOT_CONFIGURED");
        const existing = await db.collection<{ _id: string }>("grok_oauth_clients").findOne({ _id: owner }, { session });
        if (existing && !replace) throw new Error("GROK_CLIENT_EXISTS");
        await revokeGrokClient(owner, session);
        await db.collection("oauthClient").insertOne({ clientId: creds.clientId, clientSecret: creds.secretHash, name: "Grok Bot", redirectUris: [redirect], tokenEndpointAuthMethod: "client_secret_basic", grantTypes: ["authorization_code", "refresh_token"], responseTypes: ["code"], scopes: ["openid", "profile", "offline_access", "mcp:tools"], requirePKCE: true, disabled: false, createdAt: now, updatedAt: now }, { session });
        await db.collection("oauthClientResource").insertOne({ clientId: creds.clientId, resourceId: resource, createdAt: now }, { session });
        await db.collection<{ _id: string; clientId: string; generation: string }>("grok_oauth_clients").insertOne({ _id: owner, clientId: creds.clientId, generation: connection.generation }, { session });
      });
    } finally { await session.endSession(); }
    return json({ clientId: creds.clientId, clientSecret: creds.clientSecret, serverUrl: resource });
  } catch (error) {
    if (error instanceof Error && error.message === "GROK_NOT_CONFIGURED") return json({ error: "Configure a Grok routine first" }, 400);
    if (error instanceof Error && error.message === "GROK_CLIENT_EXISTS") return json({ error: "Connector credentials already exist. Confirm replacement to revoke them." }, 409);
    return failure(error);
  }
}
