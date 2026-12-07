import { getDatabase } from "@/infrastructure/database/mongodb";
import { failure, json, ownerFor, rateAllowed, readLimitedBody } from "@/infrastructure/chat/http";
import { grokAuthorized } from "@/infrastructure/delivery/grok-authorization.mjs";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const owner = await ownerFor(request);
    if (!owner) return json({ error: "Unauthorized" }, 401);
    if (!await rateAllowed(owner, "write")) return json({ error: "Too many requests" }, 429);
    if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return json({ error: "Invalid content type" }, 415);
    const raw = await readLimitedBody(request, 1024);
    if (raw === null) return json({ error: "Request too large" }, 413);
    let value: unknown;
    try { value = JSON.parse(raw); } catch { return json({ error: "Invalid request" }, 400); }
    if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).length !== 1 || typeof (value as { messageId?: unknown }).messageId !== "string" || !/^[a-f\d]{24}$/i.test((value as { messageId: string }).messageId)) return json({ error: "Invalid message" }, 400);
    const messageId = (value as { messageId: string }).messageId;
    const db = getDatabase();
    const connection = await db.collection<{ _id: string; generation: string }>("grok_connections").findOne({ _id: owner });
    if (!connection || !await grokAuthorized(db, owner, connection.generation)) return json({ error: "Connect Grok before retrying" }, 409);
    const result = await db.collection("chat_outbox").updateOne(
      { ownerId: owner, messageId, provider: "grok", connectionGeneration: connection.generation, status: { $in: ["failed", "uncertain"] } },
      { $set: { status: "pending", attempts: 0, nextAttemptAt: new Date() }, $unset: { finishedAt: "", failure: "", leaseId: "", leaseUntil: "" } },
    );
    return result.modifiedCount ? json({ success: true }) : json({ error: "Delivery cannot be retried" }, 409);
  } catch (error) { return failure(error); }
}
