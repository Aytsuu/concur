import "server-only";
import type { AssistantConnection, ChatMessage } from "@concur/contracts";
import { MongoServerError, ObjectId, type ClientSession } from "mongodb";
import { getDatabase, getMongoClient } from "@/infrastructure/database/mongodb";
import { revocationId, type TokenRevocation } from "@/infrastructure/auth/revocation";
import { grokAuthorized } from "@/infrastructure/delivery/grok-authorization.mjs";
import { openBotAuthorized } from "@/infrastructure/delivery/openbot-authorization.mjs";

type MessageDocument = {
  _id: ObjectId;
  ownerId: string;
  role: "user" | "assistant";
  author: string;
  text: string;
  createdAt: Date;
  clientMessageId?: string;
  replyToId?: string;
  idempotencyKey?: string;
};

type Subscription = { _id: string; ownerId: string; eventName: string; provider?: string; clientId?: string; tokenIssuedAt?: number; verifiedAt: Date; expiresAt: Date };
type Outbox = { _id: ObjectId; ownerId: string; messageId: string; subscriptionId: string; provider?: "grok" | "openbot"; connectionGeneration?: string; revocationGeneration?: number; createdAt: Date; status: string; attempts: number; nextAttemptAt: Date };

const messages = () => getDatabase().collection<MessageDocument>("chat_messages");
const subscriptions = () => getDatabase().collection<Subscription>("event_subscriptions");
const outbox = () => getDatabase().collection<Outbox>("chat_outbox");
let indexes: Promise<unknown> | undefined;

async function subscriptionAllowed(subscription: Subscription, session?: ClientSession): Promise<boolean> {
  if (subscription.provider !== "dot") return true;
  if (!subscription.clientId) return false;
  const revoked = await getDatabase().collection<TokenRevocation>("mcp_token_revocations").findOne({ _id: revocationId(subscription.ownerId, subscription.clientId) }, { session });
  return !revoked || (typeof subscription.tokenIssuedAt === "number" && subscription.tokenIssuedAt > revoked.revokedThrough);
}

async function subscriptionGeneration(subscription: Subscription, session: ClientSession): Promise<number | undefined> {
  if (subscription.provider !== "dot" || !subscription.clientId) return undefined;
  const revoked = await getDatabase().collection<TokenRevocation>("mcp_token_revocations").findOne({ _id: revocationId(subscription.ownerId, subscription.clientId) }, { session });
  return revoked?.revokedThrough ?? -1;
}

async function ensureIndexes() {
  indexes ??= Promise.all([
    messages().createIndex({ ownerId: 1, createdAt: 1, _id: 1 }),
    messages().createIndex({ ownerId: 1, clientMessageId: 1 }, { unique: true, partialFilterExpression: { clientMessageId: { $type: "string" } } }),
    messages().createIndex({ ownerId: 1, idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } }),
    outbox().createIndex({ ownerId: 1, messageId: 1, subscriptionId: 1 }, { unique: true }),
  ]).catch((error: unknown) => { indexes = undefined; throw error; });
  await indexes;
}

function present(message: MessageDocument): ChatMessage {
  return {
    id: message._id.toHexString(), role: message.role, author: message.author,
    text: message.text, createdAt: message.createdAt.toISOString(),
    ...(message.replyToId ? { replyToId: message.replyToId } : {}),
  };
}

export async function listMessages(ownerId: string): Promise<ChatMessage[]> {
  await ensureIndexes();
  const docs = await messages().find({ ownerId }).sort({ createdAt: -1, _id: -1 }).limit(200).toArray();
  const deliveries = await outbox().find({ ownerId, messageId: { $in: docs.map((doc) => doc._id.toHexString()) } }).toArray();
  return docs.reverse().map((doc) => {
    if (doc.role !== "user") return present(doc);
    const statuses = deliveries.filter((delivery) => delivery.messageId === doc._id.toHexString()).map((delivery) => delivery.status);
    const grok = deliveries.find((delivery) => delivery.messageId === doc._id.toHexString() && delivery.provider === "grok");
    const openbot = deliveries.find((delivery) => delivery.messageId === doc._id.toHexString() && delivery.provider === "openbot");
    const deliveryStatus = statuses.length === 0 ? "none" : statuses.includes("failed") || statuses.includes("uncertain") ? "failed" : statuses.every((status) => status === "delivered") ? "delivered" : "pending";
    const grokDeliveryStatus = grok && ["delivered", "failed", "uncertain"].includes(grok.status) ? grok.status as "delivered" | "failed" | "uncertain" : grok ? "pending" : undefined;
    const openbotDeliveryStatus = openbot && ["delivered", "failed"].includes(openbot.status) ? openbot.status as "delivered" | "failed" : openbot ? "pending" : undefined;
    return { ...present(doc), deliveryStatus, ...(grokDeliveryStatus ? { grokDeliveryStatus } : {}), ...(openbotDeliveryStatus ? { openbotDeliveryStatus } : {}) };
  });
}

export async function sendUserMessage(ownerId: string, text: string, clientMessageId: string): Promise<ChatMessage> {
  await ensureIndexes();
  const existing = await messages().findOne({ ownerId, clientMessageId });
  if (existing) {
    if (existing.text !== text) throw new Error("IDEMPOTENCY_CONFLICT");
    return present(existing);
  }
  const now = new Date();
  const message: MessageDocument = { _id: new ObjectId(), ownerId, role: "user", author: "You", text, createdAt: now, clientMessageId };
  const session = getMongoClient().startSession();
  try {
    await session.withTransaction(async () => {
      await messages().insertOne(message, { session });
      const candidates = await subscriptions().find({ ownerId, eventName: "message.created", expiresAt: { $gt: now }, verifiedAt: { $type: "date" } }, { session }).toArray();
      const targets = [];
      for (const candidate of candidates) if (await subscriptionAllowed(candidate, session)) targets.push(candidate);
      for (const target of targets) {
        const revocationGeneration = await subscriptionGeneration(target, session);
        await outbox().insertOne({
          _id: new ObjectId(), ownerId, messageId: message._id.toHexString(), subscriptionId: target._id,
          ...(revocationGeneration !== undefined ? { revocationGeneration } : {}),
          createdAt: now, status: "pending", attempts: 0, nextAttemptAt: now,
        }, { session });
      }
      const grok = await getDatabase().collection<{ _id: string; generation: string }>("grok_connections").findOne({ _id: ownerId }, { session });
      if (grok && await grokAuthorized(getDatabase(), ownerId, grok.generation, now, session)) {
        await outbox().insertOne({
          _id: new ObjectId(), ownerId, messageId: message._id.toHexString(), subscriptionId: `grok:${ownerId}`,
          provider: "grok", connectionGeneration: grok.generation, createdAt: now, status: "pending", attempts: 0, nextAttemptAt: now,
        }, { session });
      }
      const openbot = await getDatabase().collection<{ _id: string; generation: string; authorizationGeneration: string }>("openbot_connections").findOne({ _id: ownerId }, { session });
      const grant = openbot && await getDatabase().collection<{ _id: string; generation: string; active: boolean }>("openbot_oauth_grants").findOne({ _id: ownerId, active: true, generation: openbot.authorizationGeneration }, { session });
      if (openbot && grant && await openBotAuthorized(getDatabase(), ownerId, session)) {
        await outbox().insertOne({
          _id: new ObjectId(), ownerId, messageId: message._id.toHexString(), subscriptionId: `openbot:${ownerId}`,
          provider: "openbot", connectionGeneration: openbot.generation, createdAt: now, status: "pending", attempts: 0, nextAttemptAt: now,
        }, { session });
      }
    });
    return present(message);
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      const duplicate = await messages().findOne({ ownerId, clientMessageId });
      if (duplicate && duplicate.text === text) return present(duplicate);
      throw new Error("IDEMPOTENCY_CONFLICT");
    }
    throw error;
  } finally { await session.endSession(); }
}

export async function getUserMessage(ownerId: string, messageId: string): Promise<ChatMessage | null> {
  if (!ObjectId.isValid(messageId) || !/^[a-f\d]{24}$/i.test(messageId)) return null;
  const message = await messages().findOne({ _id: new ObjectId(messageId), ownerId, role: "user" });
  return message ? present(message) : null;
}

export async function submitAssistantReply(input: { ownerId: string; replyToId: string; assistantId: string; text: string; idempotencyKey: string }): Promise<ChatMessage> {
  if (!input.ownerId || !input.assistantId || input.assistantId.length > 100 || !input.text.trim() || input.text.length > 10000 || !input.idempotencyKey || input.idempotencyKey.length > 128) throw new Error("INVALID_REPLY");
  await ensureIndexes();
  if (!(await getUserMessage(input.ownerId, input.replyToId))) throw new Error("MESSAGE_NOT_FOUND");
  const existing = await messages().findOne({ ownerId: input.ownerId, idempotencyKey: input.idempotencyKey });
  if (existing) {
    if (existing.text !== input.text || existing.replyToId !== input.replyToId || existing.author !== input.assistantId) throw new Error("IDEMPOTENCY_CONFLICT");
    return present(existing);
  }
  const message: MessageDocument = { _id: new ObjectId(), ownerId: input.ownerId, role: "assistant", author: input.assistantId, text: input.text, createdAt: new Date(), replyToId: input.replyToId, idempotencyKey: input.idempotencyKey };
  try { await messages().insertOne(message); }
  catch (error) {
    if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
    const duplicate = await messages().findOne({ ownerId: input.ownerId, idempotencyKey: input.idempotencyKey });
    if (!duplicate || duplicate.text !== input.text || duplicate.replyToId !== input.replyToId || duplicate.author !== input.assistantId) throw new Error("IDEMPOTENCY_CONFLICT");
    return present(duplicate);
  }
  return present(message);
}

export async function listConnections(ownerId: string): Promise<AssistantConnection[]> {
  const clientId = process.env.MCP_DOT_CLIENT_ID;
  const userIds = ObjectId.isValid(ownerId) && /^[a-f\d]{24}$/i.test(ownerId) ? [ownerId, new ObjectId(ownerId)] : [ownerId];
  const consent = clientId && await getDatabase().collection("oauthConsent").findOne({
    userId: { $in: userIds }, clientId, scopes: "mcp:tools",
  });
  let status: AssistantConnection["status"] = "disconnected";
  if (consent && clientId) {
    status = "authorized";
    const active = await subscriptions().find({
      ownerId, clientId, provider: "dot", eventName: "message.created",
      expiresAt: { $gt: new Date() }, verifiedAt: { $type: "date" },
    }).toArray();
    for (const subscription of active) {
      if (await subscriptionAllowed(subscription)) {
        status = "connected";
        break;
      }
    }
  }
  const grok = await getDatabase().collection<{ _id: string; generation: string }>("grok_connections").findOne({ _id: ownerId });
  const grokStatus = !grok ? "disconnected" : await grokAuthorized(getDatabase(), ownerId, grok.generation) ? "connected" : "authorized";
  const openbotAuthorized = await openBotAuthorized(getDatabase(), ownerId);
  const openbot = await getDatabase().collection<{ _id: string; authorizationGeneration: string }>("openbot_connections").findOne({ _id: ownerId });
  const openbotGrant = openbot && await getDatabase().collection<{ _id: string; active: boolean; generation: string }>("openbot_oauth_grants").findOne({ _id: ownerId, active: true, generation: openbot.authorizationGeneration });
  const openbotStatus = !openbotAuthorized ? "disconnected" : openbot && openbotGrant ? "connected" : "authorized";
  return [
    { id: "dot", name: "Dot", status },
    { id: "grok", name: "Grok Bot", status: grokStatus },
    { id: "open", name: "OpenBot", status: openbotStatus },
    { id: "devin", name: "Devin Bot", status: "pending" },
    { id: "claude", name: "Claude Duet", status: "pending" },
    { id: "muse", name: "Muse AI", status: "pending" },
    { id: "minimax", name: "MiniMax Bunny", status: "pending" },
  ];
}
