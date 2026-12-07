import { listMessages, sendUserMessage } from "@/infrastructure/chat/chat";
import { failure, json, ownerFor, rateAllowed, readLimitedBody } from "@/infrastructure/chat/http";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const owner = await ownerFor(request);
    if (!owner) return json({ error: "Unauthorized" }, 401);
    if (!(await rateAllowed(owner, "read"))) return json({ error: "Too many requests" }, 429);
    return json({ messages: await listMessages(owner) });
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) {
  try {
    const owner = await ownerFor(request);
    if (!owner) return json({ error: "Unauthorized" }, 401);
    if (!(await rateAllowed(owner, "write"))) return json({ error: "Too many requests" }, 429);
    if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return json({ error: "Invalid content type" }, 415);
    const raw = await readLimitedBody(request, 16000);
    if (raw === null) return json({ error: "Message is too large" }, 413);
    let data: unknown;
    try { data = JSON.parse(raw); } catch { return json({ error: "Invalid JSON" }, 400); }
    if (!data || typeof data !== "object" || Array.isArray(data)) return json({ error: "Invalid message" }, 400);
    const { text, clientMessageId } = data as Record<string, unknown>;
    if (typeof text !== "string" || !text.trim() || text.length > 10000 || typeof clientMessageId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(clientMessageId)) {
      return json({ error: "Invalid message" }, 400);
    }
    return json({ message: await sendUserMessage(owner, text.trim(), clientMessageId) });
  } catch (error) { return failure(error); }
}
