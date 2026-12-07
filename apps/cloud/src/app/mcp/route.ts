import { createHash } from "node:crypto";
import { ObjectId } from "mongodb";
import { requireMcpAuth } from "@better-auth/mcp";
import { createMcpHandler, McpServer, ProtocolError, type ServerCapabilities } from "@modelcontextprotocol/server";
import { z } from "zod";
import { getAuth } from "@/infrastructure/auth/auth";
import { revocationId, type TokenRevocation } from "@/infrastructure/auth/revocation";
import { getDatabase } from "@/infrastructure/database/mongodb";
import { getUserMessage, submitAssistantReply } from "@/infrastructure/chat/chat";
import { decryptSecret, encryptSecret, verifyCallback } from "@/infrastructure/delivery/webhook.mjs";

export const runtime = "nodejs";

const messageId = z.string().regex(/^[a-f\d]{24}$/i);
const eventName = "message.created";
type Limit = { _id: string; count: number; expiresAt: Date };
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
type Subscription = {
  _id: string; ownerId: string; clientId: string; provider: "dot"; eventName: string;
  callbackUrl: string; encryptedSecret: string; expiresAt: Date; verifiedAt: Date;
  tokenIssuedAt: number;
  previousEncryptedSecret?: string; previousSecretExpiresAt?: Date;
};

function createServer(ownerId: string, clientId: string, tokenIssuedAt: number) {
  const server = new McpServer({ name: "Concur", version: "0.1.0" });
  server.server.registerCapabilities({ events: {} } as ServerCapabilities);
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
      const reply = await submitAssistantReply({ ownerId, replyToId: id, assistantId: "Dot", text, idempotencyKey });
      return { content: [{ type: "text", text: JSON.stringify(reply) }] };
    } catch {
      return { isError: true, content: [{ type: "text", text: "Unable to send reply. Verify the message and retry." }] };
    }
  });
  server.server.setRequestHandler("events/list", { params: z.object({}).passthrough() }, async () => ({
    events: [{
      name: eventName,
      description: "A user sent a message to their Concur conversation.",
      delivery: ["webhook"],
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      payloadSchema: { type: "object", properties: { messageId: { type: "string" }, text: { type: "string" } }, required: ["messageId", "text"], additionalProperties: false },
    }],
  }));
  const subscribe = z.object({
    name: z.literal(eventName), arguments: z.object({}).strict(),
    delivery: z.object({ mode: z.literal("webhook"), url: z.string().max(2048), secret: z.string().max(128) }).strict(),
    cursor: z.null().optional(),
    ttlMs: z.number().int().positive().nullable().optional(),
  }).strict();
  server.server.setRequestHandler("events/subscribe", { params: subscribe }, async (params) => {
    const { url, secret } = params.delivery;
    const id = `sub_${createHash("sha256").update(JSON.stringify([ownerId, clientId, eventName, url])).digest("hex")}`;
    const collection = getDatabase().collection<Subscription>("event_subscriptions");
    const previous = await collection.findOne({ _id: id, ownerId, clientId });
    if (previous && previous.tokenIssuedAt > tokenIssuedAt) throw new ProtocolError(-32015, "Subscription superseded", { reason: "stale_request" });
    const sameSecret = previous ? decryptSecret(previous.encryptedSecret) === secret : false;
    const recentlyVerified = sameSecret && previous && previous.verifiedAt.getTime() > Date.now() - 5 * 60 * 1000;
    if (!recentlyVerified) {
      if (!await withinLimit(ownerId, clientId, "subscribe", 3)) throw new ProtocolError(-32015, "Callback verification unavailable", { reason: "rate_limited" });
      try { await verifyCallback({ id, url, secret }); }
      catch (error) {
        const reason = error instanceof Error && /timeout/i.test(error.message) ? "timeout" : "challenge_failed";
        throw new ProtocolError(-32015, "Callback verification failed", { reason });
      }
    }
    const now = new Date();
    const expiresAt = new Date(now.getTime() + Math.min(params.ttlMs ?? 7 * 24 * 60 * 60 * 1000, 7 * 24 * 60 * 60 * 1000));
    const subscription: Subscription = { _id: id, ownerId, clientId, provider: "dot", eventName, callbackUrl: url, encryptedSecret: encryptSecret(secret), expiresAt, verifiedAt: now, tokenIssuedAt,
      ...(previous && !sameSecret ? { previousEncryptedSecret: previous.encryptedSecret, previousSecretExpiresAt: new Date(now.getTime() + 5 * 60 * 1000) } :
        previous?.previousSecretExpiresAt && previous.previousSecretExpiresAt > now ? { previousEncryptedSecret: previous.previousEncryptedSecret, previousSecretExpiresAt: previous.previousSecretExpiresAt } : {}),
    };
    try {
      await collection.replaceOne({ _id: id, $or: [{ tokenIssuedAt: { $lte: tokenIssuedAt } }, { tokenIssuedAt: { $exists: false } }] }, subscription, { upsert: true });
    } catch {
      throw new ProtocolError(-32015, "Subscription superseded", { reason: "stale_request" });
    }
    return { id, refreshBefore: expiresAt.toISOString(), cursor: null, truncated: false };
  });
  server.server.setRequestHandler("events/unsubscribe", { params: z.object({ name: z.literal(eventName), arguments: z.object({}).strict(), delivery: z.object({ mode: z.literal("webhook"), url: z.string().max(2048) }).strict() }).strict() }, async ({ delivery }) => {
    const id = `sub_${createHash("sha256").update(JSON.stringify([ownerId, clientId, eventName, delivery.url])).digest("hex")}`;
    await getDatabase().collection<Subscription>("event_subscriptions").deleteOne({ _id: id, ownerId, clientId, $or: [{ tokenIssuedAt: { $lte: tokenIssuedAt } }, { tokenIssuedAt: { $exists: false } }] });
    return {};
  });
  return server;
}

export async function POST(request: Request) {
  const origin = process.env.BETTER_AUTH_URL;
  const allowedClient = process.env.MCP_DOT_CLIENT_ID;
  if (process.env.MCP_AUTH_ENABLED !== "true" || !origin || !allowedClient) return new Response("Assistant integration is not configured", { status: 503 });
  const auth = getAuth();
  const handler = requireMcpAuth(auth, async (incoming, claims) => {
    const ownerId = claims.sub;
    const clientId = claims.azp;
    if (typeof ownerId !== "string" || typeof clientId !== "string" || clientId !== allowedClient || typeof claims.iat !== "number" || !Number.isInteger(claims.iat)) return new Response("Forbidden", { status: 403 });
    const revocation = await getDatabase().collection<TokenRevocation>("mcp_token_revocations").findOne({ _id: revocationId(ownerId, clientId) });
    if (revocation && (typeof claims.iat !== "number" || !Number.isInteger(claims.iat) || claims.iat <= revocation.revokedThrough)) return new Response("Authorization revoked", { status: 403 });
    const client = await getDatabase().collection("oauthClient").findOne({ clientId, tokenEndpointAuthMethod: "private_key_jwt" });
    if (!client) return new Response("Forbidden", { status: 403 });
    const userIds = ObjectId.isValid(ownerId) ? [ownerId, new ObjectId(ownerId)] : [ownerId];
    const consent = await getDatabase().collection("oauthConsent").findOne({ userId: { $in: userIds }, clientId, scopes: "mcp:tools" });
    if (!consent) return new Response("Authorization revoked", { status: 403 });
    if (!await withinLimit(ownerId, clientId, "request", 120)) return new Response("Too many requests", { status: 429, headers: { "Retry-After": "60" } });
    return createMcpHandler(() => createServer(ownerId, clientId, claims.iat as number), { legacy: "reject", maxRequestBodySize: 65536 }).fetch(incoming);
  }, { resource: `${new URL(origin).origin}/mcp`, requiredScopes: ["mcp:tools"] });
  return handler(request);
}
