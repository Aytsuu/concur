import { createHash } from "node:crypto";
import { ObjectId } from "mongodb";
import { requireMcpAuth } from "@better-auth/mcp";
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { getGrokAuth } from "@/infrastructure/auth/grok-auth";
import { getDatabase } from "@/infrastructure/database/mongodb";
import { getUserMessage, submitAssistantReply } from "@/infrastructure/chat/chat";
import { grokAuthorized } from "@/infrastructure/delivery/grok-authorization.mjs";

export const runtime = "nodejs";

const messageId = z.string().regex(/^[a-f\d]{24}$/i);
type Limit = { _id: string; count: number; expiresAt: Date };
type GrokClient = { _id: string; clientId: string; generation: string };
type GrokBinding = { _id: string; clientId: string; generation: string; tokenIssuedAt: number; tokenHash?: string; expiresAt: Date };
let rateIndex: Promise<string> | undefined;

async function withinLimit(ownerId: string, clientId: string, kind: string, maximum: number) {
  const minute = Math.floor(Date.now() / 60000);
  const id = createHash("sha256").update(JSON.stringify([ownerId, clientId, kind, minute])).digest("hex");
  const limits = getDatabase().collection<Limit>("mcp_rate_limits");
  rateIndex ??= limits.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch((error: unknown) => { rateIndex = undefined; throw error; });
  await rateIndex;
  const result = await limits.findOneAndUpdate(
    { _id: id },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((minute + 2) * 60000) } },
    { upsert: true, returnDocument: "after" },
  );
  return Boolean(result && result.count <= maximum);
}

function createServer(ownerId: string) {
  const server = new McpServer({ name: "Concur", version: "0.1.0" });
  server.registerTool("get_message", {
    description: "Read a user message from the connected Concur conversation.",
    inputSchema: z.object({ messageId }),
  }, async ({ messageId: id }) => {
    const message = await getUserMessage(ownerId, id);
    return message
      ? { content: [{ type: "text", text: JSON.stringify(message) }] }
      : { isError: true, content: [{ type: "text", text: "Message not found." }] };
  });
  server.registerTool("send_reply", {
    description: "Send a reply to a user message in the connected Concur conversation. Reuse the same idempotency key for retries.",
    inputSchema: z.object({ messageId, text: z.string().trim().min(1).max(10000), idempotencyKey: z.string().uuid() }),
  }, async ({ messageId: id, text, idempotencyKey }) => {
    try {
      const reply = await submitAssistantReply({ ownerId, replyToId: id, assistantId: "Grok Bot", text, idempotencyKey });
      return { content: [{ type: "text", text: JSON.stringify(reply) }] };
    } catch {
      return { isError: true, content: [{ type: "text", text: "Unable to send reply. Verify the message and retry." }] };
    }
  });
  return server;
}

async function handle(request: Request) {
  const origin = process.env.BETTER_AUTH_URL;
  if (process.env.MCP_AUTH_ENABLED !== "true" || !origin) return new Response("Assistant integration is not configured", { status: 503 });
  const base = new URL(origin).origin;
  const handler = requireMcpAuth(getGrokAuth(), async (incoming, claims) => {
    const ownerId = claims.sub;
    const clientId = claims.azp;
    if (typeof ownerId !== "string" || typeof clientId !== "string" || typeof claims.iat !== "number" || !Number.isInteger(claims.iat)) return new Response("Forbidden", { status: 403 });
    const db = getDatabase();
    const client = await db.collection<GrokClient>("grok_oauth_clients").findOne({ clientId });
    if (!client || client._id !== ownerId) return new Response("Forbidden", { status: 403 });
    const connection = await db.collection<{ _id: string; generation: string }>("grok_connections").findOne({ _id: ownerId, generation: client.generation });
    if (!connection) return new Response("Forbidden", { status: 403 });
    const binding = await db.collection<GrokBinding>("grok_mcp_bindings").findOne({ _id: ownerId, clientId, generation: client.generation });
    const token = incoming.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
    if (!binding || binding.tokenIssuedAt !== claims.iat || !(binding.expiresAt instanceof Date) || binding.expiresAt <= new Date() || !token || (binding.tokenHash && binding.tokenHash !== createHash("sha256").update(token).digest("base64url"))) return new Response("Forbidden", { status: 403 });
    const userIds = ObjectId.isValid(ownerId) && /^[a-f\d]{24}$/i.test(ownerId) ? [ownerId, new ObjectId(ownerId)] : [ownerId];
    const consent = await db.collection("oauthConsent").findOne({ userId: { $in: userIds }, clientId, scopes: "mcp:tools" });
    if (!consent || !await grokAuthorized(db, ownerId, client.generation)) return new Response("Authorization revoked", { status: 403 });
    if (!await withinLimit(ownerId, clientId, "request", 120)) return new Response("Too many requests", { status: 429, headers: { "Retry-After": "60" } });
    return createMcpHandler(() => createServer(ownerId), { legacy: "stateless", maxRequestBodySize: 65536 }).fetch(incoming);
  }, { resource: `${base}/mcp/grok`, issuer: `${base}/api/grok-auth`, requiredScopes: ["mcp:tools"] });
  return handler(request);
}

export const GET = handle;
export const POST = handle;
export const DELETE = handle;
