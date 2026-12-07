import { createHash } from "node:crypto";
import { ObjectId } from "mongodb";
import { decryptSecret } from "./webhook.mjs";
import { openBotAuthorized } from "./openbot-authorization.mjs";

function replyKey(itemId) {
  const bytes = createHash("sha256").update(`openbot:${itemId}`).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export async function processOpenBot(db, item, match, now, send) {
  const outbox = db.collection("chat_outbox");
  const done = (status, failure) => outbox.updateOne(match, { $set: { status, ...(failure ? { failure } : {}), finishedAt: now }, $unset: { leaseId: "", leaseUntil: "", ...(!failure ? { failure: "" } : {}) } });
  const retry = async () => {
    // The provider deduplicates for seven days; never retry after that window.
    // Sleeping hosted servers can take up to 30 minutes to wake again.
    const exhausted = item.attempts >= 60 || now.getTime() - item.createdAt.getTime() >= 6 * 86400000;
    if (exhausted) return done("failed", "delivery_failed");
    const delay = Math.min(60000, 1000 * 2 ** Math.min(item.attempts, 6));
    return outbox.updateOne(match, { $set: { status: "pending", failure: "delivery_failed", nextAttemptAt: new Date(now.getTime() + delay) }, $unset: { leaseId: "", leaseUntil: "" } });
  };
  try {
    if (!(item.createdAt instanceof Date) || now.getTime() - item.createdAt.getTime() >= 6 * 86400000) return await done("failed", "delivery_expired");
    const connection = await db.collection("openbot_connections").findOne({ _id: item.ownerId, generation: item.connectionGeneration });
    const message = ObjectId.isValid(item.messageId) && await db.collection("chat_messages").findOne({ _id: new ObjectId(item.messageId), ownerId: item.ownerId, role: "user" });
    const grant = connection && await db.collection("openbot_oauth_grants").findOne({ _id: item.ownerId, active: true, generation: connection.authorizationGeneration });
    if (!connection || !grant || !message || !await openBotAuthorized(db, item.ownerId)) return await done("failed", "authorization_or_message_unavailable");
    const deliveryId = `concur_${item._id}`;
    const body = JSON.stringify({ type: "concur.message.created", occurredAt: message.createdAt.toISOString(), data: { messageId: item.messageId, text: message.text, idempotencyKey: replyKey(item._id) } });
    const result = await send({ url: decryptSecret(connection.encryptedUrl), secret: decryptSecret(connection.encryptedSecret) }, deliveryId, body);
    if (result.status === 200 || result.status === 202) return await done("delivered");
    if (result.status === 429 || result.status === 503) return await retry();
    return await done("failed", "delivery_rejected");
  } catch { return await retry(); }
}
