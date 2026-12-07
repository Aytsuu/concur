import "server-only";
import { getAuth } from "@/infrastructure/auth/auth";
import { getDatabase } from "@/infrastructure/database/mongodb";
import { MongoServerError } from "mongodb";

let rateIndexes: Promise<unknown> | undefined;

export async function ownerFor(request: Request): Promise<string | null> {
  // App APIs accept bearer sessions only: ambient browser cookies cannot issue writes.
  if (!/^Bearer\s+\S+$/i.test(request.headers.get("authorization") ?? "")) return null;
  const headers = new Headers(request.headers);
  headers.delete("cookie");
  const session = await getAuth().api.getSession({ headers });
  return session?.user.id ?? null;
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}

export function failure(error: unknown): Response {
  if (error instanceof Error && error.message === "IDEMPOTENCY_CONFLICT") return json({ error: "Message identifier already used" }, 409);
  console.error("Chat request failed", error);
  return json({ error: "Unable to process chat request" }, 500);
}

export async function rateAllowed(owner: string, operation: "read" | "write"): Promise<boolean> {
  const now = Date.now();
  const minute = Math.floor(now / 60000);
  const limits = getDatabase().collection<{ key: string; count: number; expiresAt: Date }>("chat_rate_limits");
  rateIndexes ??= Promise.all([limits.createIndex({ key: 1 }, { unique: true }), limits.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })]).catch((error: unknown) => { rateIndexes = undefined; throw error; });
  await rateIndexes;
  const key = `${owner}:${operation}:${minute}`;
  const increment = () => limits.findOneAndUpdate(
    { key },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((minute + 2) * 60000) } },
    { upsert: true, returnDocument: "after" },
  );
  let entry;
  try { entry = await increment(); }
  catch (error) {
    if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
    entry = await increment();
  }
  return !!entry && entry.count <= (operation === "write" ? 30 : 120);
}

export async function readLimitedBody(request: Request, maxBytes: number): Promise<string | null> {
  const length = request.headers.get("content-length");
  if (length && (!/^\d+$/.test(length) || Number(length) > maxBytes)) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let result = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) { await reader.cancel(); return null; }
      result += decoder.decode(value, { stream: true });
    }
    return result + decoder.decode();
  } finally { reader.releaseLock(); }
}
