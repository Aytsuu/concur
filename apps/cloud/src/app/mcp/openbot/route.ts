import { createHash } from "node:crypto";
import { requireMcpAuth } from "@better-auth/mcp";
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { getOpenBotAuth } from "@/infrastructure/auth/openbot-auth";
import { OPENBOT_CLIENT_ID } from "@/infrastructure/auth/openbot-policy.mjs";
import { openBotAuthorized, type OpenBotAccessBinding, type OpenBotGrant } from "@/infrastructure/auth/openbot";
import { getDatabase } from "@/infrastructure/database/mongodb";
import { getUserMessage, submitAssistantReply } from "@/infrastructure/chat/chat";
import { registerOpenBotRoutine } from "@/infrastructure/chat/openbot";

export const runtime = "nodejs";
const messageId = z.string().regex(/^[a-f\d]{24}$/i);
type Limit = { _id: string; count: number; expiresAt: Date };
let rateIndex: Promise<string> | undefined;

async function withinLimit(ownerId: string, kind: string, maximum: number) {
  const minute = Math.floor(Date.now() / 60000);
  const id = createHash("sha256").update(JSON.stringify([ownerId, "openbot", kind, minute])).digest("hex");
  const limits = getDatabase().collection<Limit>("mcp_rate_limits");
  rateIndex ??= limits.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch((error: unknown) => { rateIndex = undefined; throw error; });
  await rateIndex;
  const result = await limits.findOneAndUpdate({ _id: id }, { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((minute + 2) * 60000) } }, { upsert: true, returnDocument: "after" });
  return Boolean(result && result.count <= maximum);
}

function createServer(ownerId: string) {
  const server = new McpServer({ name: "Concur", version: "0.1.0" });
  server.registerTool("get_message", {
    description: "Read a user message from the connected Concur conversation.", inputSchema: z.object({ messageId }),
  }, async ({ messageId: id }) => {
    const message = await getUserMessage(ownerId, id);
    return message ? { content: [{ type: "text", text: JSON.stringify(message) }] } : { isError: true, content: [{ type: "text", text: "Message not found." }] };
  });
  server.registerTool("send_reply", {
    description: "Send a reply to a Concur message. Reuse the same UUID idempotency key for retries.",
    inputSchema: z.object({ messageId, text: z.string().trim().min(1).max(10000), idempotencyKey: z.string().uuid() }),
  }, async ({ messageId: id, text, idempotencyKey }) => {
    try {
      const reply = await submitAssistantReply({ ownerId, replyToId: id, assistantId: "OpenBot", text, idempotencyKey });
      return { content: [{ type: "text", text: JSON.stringify(reply) }] };
    } catch { return { isError: true, content: [{ type: "text", text: "Unable to send reply. Verify the message and retry." }] }; }
  });
  server.registerTool("register_openbot_routine", {
    description: "Register the OpenBot webhook routine for an explicitly initiated Concur setup. Never place the secret in chat.",
    inputSchema: z.object({ url: z.string().min(1).max(2048), secret: z.string().min(1).max(256), setupToken: z.string().min(1).max(128) }).strict(),
  }, async (input) => {
    try {
      if (!await withinLimit(ownerId, "register", 5)) return { isError: true, content: [{ type: "text", text: "Too many setup attempts. Try again later." }] };
      await registerOpenBotRoutine(ownerId, input);
      return { content: [{ type: "text", text: "OpenBot routine registered. Send a message in Concur to test it." }] };
    } catch { return { isError: true, content: [{ type: "text", text: "Unable to register the routine. Check the setup and try again." }] }; }
  });
  return server;
}

async function handle(request: Request) {
  const origin = process.env.BETTER_AUTH_URL;
  if (process.env.MCP_AUTH_ENABLED !== "true" || !origin) return new Response("Assistant integration is not configured", { status: 503 });
  const base = new URL(origin).origin;
  const handler = requireMcpAuth(getOpenBotAuth(), async (incoming, claims) => {
    const ownerId = claims.sub;
    if (typeof ownerId !== "string" || claims.azp !== OPENBOT_CLIENT_ID || typeof claims.jti !== "string") return new Response("Forbidden", { status: 403 });
    const db = getDatabase();
    const binding = await db.collection<OpenBotAccessBinding>("openbot_access_bindings").findOne({ _id: claims.jti, ownerId, expiresAt: { $gt: new Date() } });
    if (!binding || !await db.collection<OpenBotGrant>("openbot_oauth_grants").findOne({ _id: ownerId, generation: binding.generation, active: true }) || !await openBotAuthorized(ownerId)) return new Response("Authorization revoked", { status: 403 });
    if (!await withinLimit(ownerId, "request", 120)) return new Response("Too many requests", { status: 429, headers: { "Retry-After": "60" } });
    return createMcpHandler(() => createServer(ownerId), { legacy: "stateless", maxRequestBodySize: 65536 }).fetch(incoming);
  }, { resource: `${base}/mcp/openbot`, issuer: `${base}/api/openbot-auth`, requiredScopes: ["mcp:tools"] });
  return handler(request);
}

export const GET = handle;
export const POST = handle;
export const DELETE = handle;
