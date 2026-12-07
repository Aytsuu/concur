import { createHash, randomUUID } from "node:crypto";
import { ObjectId } from "mongodb";
import { decryptSecret, sendWebhook } from "./webhook.mjs";
import { sendGrokWebhook } from "./grok-webhook.mjs";
import { grokAuthorized } from "./grok-authorization.mjs";
import { sendOpenBotWebhook } from "./openbot-webhook.mjs";
import { processOpenBot } from "./openbot-delivery.mjs";

const MAX_ATTEMPTS = 6;
const LEASE_MS = 30_000;

/** Process a single claim; injected send is for an isolated in-process test receiver. */
export async function processOne(db, { send = sendWebhook, sendGrok = sendGrokWebhook, sendOpenBot = sendOpenBotWebhook, now = new Date() } = {}) {
  const outbox = db.collection("chat_outbox");
  const leaseId = randomUUID();
  const item = await outbox.findOneAndUpdate({
    $or: [
      { status: "pending", nextAttemptAt: { $lte: now } },
      { status: "processing", leaseUntil: { $lte: now } },
    ],
  }, {
    $set: { status: "processing", leaseId, leaseUntil: new Date(now.getTime() + LEASE_MS) },
    $inc: { attempts: 1 },
  }, { sort: { createdAt: 1 }, returnDocument: "after" });
  if (!item) return false;

  const match = { _id: item._id, status: "processing", leaseId };
  if (item.provider === "openbot") {
    await processOpenBot(db, item, match, now, sendOpenBot);
    return true;
  }
  if (item.provider === "grok") {
    // A crashed worker may have sent the request before losing its lease.
    if (item.attempts > 1) {
      await outbox.updateOne(match, { $set: { status: "uncertain", failure: "delivery_unknown", finishedAt: now }, $unset: { leaseId: "", leaseUntil: "" } });
      return true;
    }
    try {
      const connection = await db.collection("grok_connections").findOne({ _id: item.ownerId, generation: item.connectionGeneration });
      const message = ObjectId.isValid(item.messageId) && await db.collection("chat_messages").findOne({ _id: new ObjectId(item.messageId), ownerId: item.ownerId, role: "user" });
      if (!connection || !message || !await grokAuthorized(db, item.ownerId, connection.generation, now)) {
        await outbox.updateOne(match, { $set: { status: "failed", failure: "authorization_or_message_unavailable", finishedAt: now }, $unset: { leaseId: "", leaseUntil: "" } });
        return true;
      }
      const bytes = createHash("sha256").update(`grok:${item._id}`).digest().subarray(0, 16);
      bytes[6] = (bytes[6] & 15) | 64;
      bytes[8] = (bytes[8] & 63) | 128;
      const hex = bytes.toString("hex");
      const idempotencyKey = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
      const result = await sendGrok({ url: decryptSecret(connection.encryptedUrl), key: decryptSecret(connection.encryptedKey) }, JSON.stringify({ messageId: item.messageId, text: message.text, idempotencyKey }));
      await outbox.updateOne(match, { $set: { status: result.status === 200 ? "delivered" : "failed", ...(result.status === 200 ? {} : { failure: "delivery_rejected" }), finishedAt: new Date() }, $unset: { leaseId: "", leaseUntil: "" } });
    } catch {
      // An exception may occur after the remote routine accepted the request.
      await outbox.updateOne(match, { $set: { status: "uncertain", failure: "delivery_unknown", finishedAt: new Date() }, $unset: { leaseId: "", leaseUntil: "" } });
    }
    return true;
  }
  try {
    const subscription = await db.collection("event_subscriptions").findOne({
      _id: item.subscriptionId, ownerId: item.ownerId, eventName: "message.created",
      verifiedAt: { $type: "date" }, expiresAt: { $gt: now },
    });
    const ownerIds = ObjectId.isValid(item.ownerId) ? [item.ownerId, new ObjectId(item.ownerId)] : [item.ownerId];
    const consent = subscription && typeof subscription.clientId === "string" && subscription.clientId && await db.collection("oauthConsent").findOne({
      userId: { $in: ownerIds }, clientId: subscription.clientId, scopes: "mcp:tools",
    });
    const revocationId = subscription?.provider === "dot" && typeof subscription.clientId === "string"
      ? createHash("sha256").update(JSON.stringify([item.ownerId, subscription.clientId])).digest("hex") : null;
    const revocation = revocationId && await db.collection("mcp_token_revocations").findOne({ _id: revocationId });
    const stale = revocation && (typeof subscription.tokenIssuedAt !== "number" || subscription.tokenIssuedAt <= revocation.revokedThrough || item.revocationGeneration !== revocation.revokedThrough);
    const message = ObjectId.isValid(item.messageId) && await db.collection("chat_messages").findOne({
      _id: new ObjectId(item.messageId), ownerId: item.ownerId, role: "user",
    });
    if (!subscription || !consent || !message || stale) {
      await outbox.updateOne(match, { $set: { status: "failed", failure: "authorization_or_message_unavailable", finishedAt: now }, $unset: { leaseId: "", leaseUntil: "" } });
      return true;
    }
    const eventId = `evt_${item._id.toString()}`;
    const body = JSON.stringify({ eventId, name: "message.created", timestamp: message.createdAt.toISOString(), data: { messageId: item.messageId, text: message.text }, cursor: null });
    const previousSecret = subscription.previousEncryptedSecret && subscription.previousSecretExpiresAt instanceof Date && subscription.previousSecretExpiresAt > now
      ? decryptSecret(subscription.previousEncryptedSecret) : undefined;
    const result = await send({ id: subscription._id, url: subscription.callbackUrl, secret: decryptSecret(subscription.encryptedSecret), previousSecret }, eventId, body);
    if (result.status === 410 || result.status === 413) {
      await outbox.updateOne(match, { $set: { status: "failed", failure: "delivery_rejected", finishedAt: new Date() }, $unset: { leaseId: "", leaseUntil: "" } });
      return true;
    }
    if (result.status < 200 || result.status >= 300) throw new Error(`Callback returned ${result.status}`);
    await outbox.updateOne(match, { $set: { status: "delivered", finishedAt: new Date() }, $unset: { leaseId: "", leaseUntil: "", failure: "" } });
  } catch {
    const exhausted = item.attempts >= MAX_ATTEMPTS;
    const delay = Math.min(60_000, 1000 * 2 ** Math.min(item.attempts, 6));
    await outbox.updateOne(match, { $set: {
      status: exhausted ? "failed" : "pending", failure: "delivery_failed",
      nextAttemptAt: new Date(now.getTime() + delay),
      ...(exhausted ? { finishedAt: new Date() } : {}),
    }, $unset: { leaseId: "", leaseUntil: "" } });
  }
  return true;
}
