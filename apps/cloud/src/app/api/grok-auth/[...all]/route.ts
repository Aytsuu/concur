import { toNextJsHandler } from "better-auth/next-js";
import { createHash } from "node:crypto";
import { getGrokAuth } from "@/infrastructure/auth/grok-auth";
import { getDatabase } from "@/infrastructure/database/mongodb";

export const runtime = "nodejs";
const invalid = () => Response.json({ error: "invalid_grant" }, { status: 400 });
function withBasicClientAuth(request: Request, form: FormData) {
  if (request.headers.get("authorization")?.toLowerCase().startsWith("basic ")) return request;
  const clientId = form.get("client_id");
  const clientSecret = form.get("client_secret");
  if (typeof clientId !== "string" || typeof clientSecret !== "string") return request;
  const body = new URLSearchParams();
  for (const [key, value] of form.entries()) if (key !== "client_secret" && typeof value === "string") body.append(key, value);
  const headers = new Headers(request.headers);
  headers.set("authorization", `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`);
  headers.delete("content-length");
  return new Request(request.url, { method: "POST", headers, body });
}
async function activeClient(clientId: string, ownerId?: string) {
  const db = getDatabase();
  const record = await db.collection<{ _id: string; clientId: string; generation: string }>("grok_oauth_clients").findOne({ clientId });
  if (!record || (ownerId && record._id !== ownerId)) return null;
  const connection = await db.collection<{ _id: string; generation: string }>("grok_connections").findOne({ _id: record._id, generation: record.generation });
  return connection ? record : null;
}
export async function GET(request: Request) {
  const url = new URL(request.url);
  if (url.pathname.endsWith("/oauth2/authorize")) {
    const clientId = url.searchParams.get("client_id");
    if (!clientId || !await activeClient(clientId)) return invalid();
    const prompt = url.searchParams.get("prompt")?.split(/\s+/).filter(Boolean) ?? [];
    if (!prompt.includes("none") && !prompt.includes("consent")) { url.searchParams.set("prompt", [...prompt, "consent"].join(" ")); request = new Request(url, request); }
  }
  return toNextJsHandler(getGrokAuth()).GET(request);
}
export async function POST(request: Request) {
  if (!new URL(request.url).pathname.endsWith("/oauth2/token")) return toNextJsHandler(getGrokAuth()).POST(request);
  if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/x-www-form-urlencoded") return invalid();
  if (!request.body || Number(request.headers.get("content-length") || 0) > 16384) return invalid();
  try {
    const reader = request.body.getReader(); const chunks: Uint8Array[] = []; let size = 0;
    for (;;) { const { value, done } = await reader.read(); if (done) break; size += value.byteLength; if (size > 16384) { await reader.cancel(); return invalid(); } chunks.push(value); }
    const headers = new Headers(request.headers); headers.delete("content-length");
    const buffered = new Request(request.url, { method: "POST", headers, body: Buffer.concat(chunks) });
    const form = await buffered.clone().formData();
    for (const field of ["grant_type", "code", "client_id", "client_secret", "redirect_uri", "code_verifier", "resource"]) if (form.getAll(field).length > 1) return invalid();
    if (form.get("grant_type") !== "authorization_code") return invalid();
    const code = form.get("code"); if (typeof code !== "string" || code.length > 512) return invalid();
    const identifier = createHash("sha256").update(code).digest("base64url");
    const verification = await getDatabase().collection("verification").findOne({ identifier });
    if (!verification) return invalid();
    const stored = JSON.parse(verification.value);
    if (stored.type !== "authorization_code" || typeof stored.userId !== "string" || typeof stored.query?.client_id !== "string") return invalid();
    const client = await activeClient(stored.query.client_id, stored.userId); if (!client) return invalid();
    const response = await toNextJsHandler(getGrokAuth()).POST(withBasicClientAuth(buffered, form));
    if (!response.ok) return response;
    if (!await activeClient(client.clientId, client._id)) return invalid();
    const result = await response.clone().json();
    if (typeof result.access_token !== "string") return invalid();
    const payload = JSON.parse(Buffer.from(result.access_token.split(".")[1], "base64url").toString("utf8"));
    if (payload.sub !== client._id || payload.azp !== client.clientId || !Number.isInteger(payload.iat) || !Number.isInteger(payload.exp)) return invalid();
    await getDatabase().collection<{ _id: string; clientId: string; generation: string; tokenIssuedAt: number; expiresAt: Date }>("grok_mcp_bindings").replaceOne({ _id: client._id }, { _id: client._id, clientId: client.clientId, generation: client.generation, tokenIssuedAt: payload.iat, expiresAt: new Date(payload.exp * 1000) }, { upsert: true });
    if (!await activeClient(client.clientId, client._id)) { await getDatabase().collection<{ _id: string }>("grok_mcp_bindings").deleteOne({ _id: client._id }); return invalid(); }
    return response;
  } catch { return invalid(); }
}
