import { getDatabase, getMongoClient } from "@/infrastructure/database/mongodb";
import { failure, json, ownerFor, rateAllowed, readLimitedBody } from "@/infrastructure/chat/http";
import { grokState, saveGrok } from "@/infrastructure/chat/grok";
import { finishDisconnect } from "@/infrastructure/chat/disconnect-cleanup.mjs";
import { revokeGrokClient } from "@/infrastructure/auth/grok";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const owner = await ownerFor(request);
    if (!owner) return json({ error: "Unauthorized" }, 401);
    if (!await rateAllowed(owner, "read")) return json({ error: "Too many requests" }, 429);
    return json(await grokState(owner));
  } catch (error) { return failure(error); }
}

export async function PUT(request: Request) {
  try {
    const owner = await ownerFor(request);
    if (!owner) return json({ error: "Unauthorized" }, 401);
    if (!await rateAllowed(owner, "write")) return json({ error: "Too many requests" }, 429);
    if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return json({ error: "Invalid content type" }, 415);
    const body = await readLimitedBody(request, 8192);
    if (body === null) return json({ error: "Request too large" }, 413);
    let value: unknown;
    try { value = JSON.parse(body); } catch { return json({ error: "Invalid request" }, 400); }
    if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).some((key) => key !== "url" && key !== "key") || typeof (value as Record<string, unknown>).url !== "string" || typeof (value as Record<string, unknown>).key !== "string") return json({ error: "Invalid request" }, 400);
    try { await saveGrok(owner, (value as {url: string}).url, (value as {key: string}).key); }
    catch (error) { if (error instanceof Error && /Invalid (Grok routine|callback URL)/i.test(error.message)) return json({ error: "Enter a valid HTTPS routine URL and key" }, 400); throw error; }
    return json(await grokState(owner));
  } catch (error) { return failure(error); }
}

export async function DELETE(request: Request) {
  try {
    const owner = await ownerFor(request);
    if (!owner) return json({ error: "Unauthorized" }, 401);
    if (!await rateAllowed(owner, "write")) return json({ error: "Too many requests" }, 429);
    const db = getDatabase();
    const session = getMongoClient().startSession();
    try {
      await session.withTransaction(async () => {
        await db.collection<{ _id: string }>("grok_connections").deleteOne({ _id: owner }, { session });
        await db.collection("grok_pairings").deleteMany({ ownerId: owner }, { session });
        await revokeGrokClient(owner, session);
      });
    } finally { await session.endSession(); }
    return json({ configured: false, replyAuthorized: false, ...(await finishDisconnect({ provider: "grok" })) });
  } catch (error) { return failure(error); }
}
