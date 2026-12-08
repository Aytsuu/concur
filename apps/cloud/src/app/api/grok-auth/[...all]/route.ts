import { toNextJsHandler } from "better-auth/next-js";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { getGrokAuth } from "@/infrastructure/auth/grok-auth";
import { getDatabase, getMongoClient } from "@/infrastructure/database/mongodb";

export const runtime = "nodejs";
const invalid = () => Response.json({ error: "invalid_grant" }, { status: 400 });
const digest = (value: string) => createHash("sha256").update(value).digest("base64url");
type GrokClient = { _id: string; clientId: string; generation: string };
type RefreshBinding = { _id: string; ownerId: string; clientId: string; generation: string; used?: boolean };
type AuthorizationEpoch = { _id: string; epoch: string; revokedAt?: Date; checkedAt?: Date };

async function authorizationEpoch(ownerId: string) {
  const epochs = getDatabase().collection<AuthorizationEpoch>("grok_authorization_epochs");
  await epochs.updateOne({ _id: ownerId }, { $setOnInsert: { epoch: randomUUID() } }, { upsert: true });
  return epochs.findOne({ _id: ownerId });
}

function clientCredentials(request: Request, form: FormData) {
  const auth = request.headers.get("authorization");
  if (auth) {
    if (!/^Basic [A-Za-z0-9+/]+={0,2}$/i.test(auth) || form.has("client_secret")) return null;
    const decoded = Buffer.from(auth.slice(6), "base64").toString("utf8");
    const colon = decoded.indexOf(":");
    if (colon < 1) return null;
    return { clientId: decoded.slice(0, colon), secret: decoded.slice(colon + 1) };
  }
  const clientId = form.get("client_id");
  const secret = form.get("client_secret");
  return typeof clientId === "string" && typeof secret === "string" ? { clientId, secret } : null;
}

async function authenticatedClient(request: Request, form: FormData): Promise<GrokClient | null> {
  const credentials = clientCredentials(request, form);
  if (!credentials || credentials.clientId.length > 256 || credentials.secret.length > 1024) return null;
  const db = getDatabase();
  const client = await activeClient(credentials.clientId);
  if (!client) return null;
  const record = await db.collection("oauthClient").findOne({ clientId: client.clientId, disabled: { $ne: true } });
  if (!record || typeof record.clientSecret !== "string") return null;
  const actual = Buffer.from(digest(credentials.secret));
  const expected = Buffer.from(record.clientSecret);
  return actual.length === expected.length && timingSafeEqual(actual, expected) ? client : null;
}

async function revokeGrant(client: GrokClient) {
  const db = getDatabase();
  const session = getMongoClient().startSession();
  try {
    await session.withTransaction(async () => {
      const current = await db.collection<GrokClient>("grok_oauth_clients").findOne({ _id: client._id, clientId: client.clientId }, { session });
      if (!current) return;
      await db.collection<AuthorizationEpoch>("grok_authorization_epochs").updateOne({ _id: client._id }, { $set: { epoch: randomUUID(), revokedAt: new Date() } }, { upsert: true, session });
      await db.collection("oauthConsent").deleteMany({ clientId: client.clientId }, { session });
      await db.collection("oauthRefreshToken").deleteMany({ clientId: client.clientId }, { session });
      await db.collection<RefreshBinding>("grok_refresh_bindings").deleteMany({ ownerId: client._id, clientId: client.clientId }, { session });
      await db.collection<{ _id: string; clientId: string; generation: string }>("grok_persistent_grants").deleteOne({ _id: client._id, clientId: client.clientId }, { session });
      await db.collection<{ _id: string; clientId: string; generation: string }>("grok_mcp_bindings").deleteOne({ _id: client._id, clientId: client.clientId }, { session });
    });
  } finally { await session.endSession(); }
}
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
    const client = clientId && await activeClient(clientId);
    if (!client || !clientId) return invalid();
    const session = await getGrokAuth().api.getSession({ headers: request.headers });
    if (session?.user.id && session.user.id !== client._id) return new Response("Forbidden", { status: 403 });
    // Upgrade registrations in place; the secret and owner binding stay unchanged.
    await getDatabase().collection("oauthClient").updateOne({ clientId }, { $addToSet: { grantTypes: { $each: ["authorization_code", "refresh_token"] }, scopes: { $each: ["openid", "profile", "offline_access", "mcp:tools"] } } });
    const prompt = url.searchParams.get("prompt")?.split(/\s+/).filter(Boolean) ?? [];
    if (!prompt.includes("none") && !prompt.includes("consent")) { url.searchParams.set("prompt", [...prompt, "consent"].join(" ")); request = new Request(url, request); }
  }
  return toNextJsHandler(getGrokAuth()).GET(request);
}
export async function POST(request: Request) {
  const path = new URL(request.url).pathname;
  if (!path.endsWith("/oauth2/token") && !path.endsWith("/oauth2/revoke")) {
    if (path.endsWith("/oauth2/consent")) {
      const second = Math.floor(Date.now() / 1000);
      const recent = await getDatabase().collection<AuthorizationEpoch>("grok_authorization_epochs").findOne({ revokedAt: { $gte: new Date(second * 1000) } });
      if (recent) await new Promise((resolve) => setTimeout(resolve, (second + 1) * 1000 - Date.now() + 5));
    }
    return toNextJsHandler(getGrokAuth()).POST(request);
  }
  if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/x-www-form-urlencoded") return invalid();
  if (!request.body || Number(request.headers.get("content-length") || 0) > 16384) return invalid();
  try {
    const reader = request.body.getReader(); const chunks: Uint8Array[] = []; let size = 0;
    for (;;) { const { value, done } = await reader.read(); if (done) break; size += value.byteLength; if (size > 16384) { await reader.cancel(); return invalid(); } chunks.push(value); }
    const headers = new Headers(request.headers); headers.delete("content-length");
    const buffered = new Request(request.url, { method: "POST", headers, body: Buffer.concat(chunks) });
    const form = await buffered.clone().formData();
    if (path.endsWith("/oauth2/revoke")) {
      for (const field of ["token", "client_id", "client_secret", "token_type_hint"]) if (form.getAll(field).length > 1) return invalid();
      const client = await authenticatedClient(buffered, form);
      const token = form.get("token");
      if (!client || typeof token !== "string" || token.length > 4096) return invalid();
      const db = getDatabase();
      const refresh = await db.collection<RefreshBinding>("grok_refresh_bindings").findOne({ _id: digest(token), ownerId: client._id, clientId: client.clientId, generation: client.generation });
      const access = await db.collection<{ _id: string; clientId: string; generation: string; tokenHash: string }>("grok_mcp_bindings").findOne({ _id: client._id, clientId: client.clientId, generation: client.generation, tokenHash: digest(token) });
      if (refresh || access) await revokeGrant(client);
      return new Response(null, { status: 200, headers: { "Cache-Control": "no-store" } });
    }
    for (const field of ["grant_type", "code", "client_id", "client_secret", "redirect_uri", "code_verifier", "resource", "refresh_token", "scope"]) if (form.getAll(field).length > 1) return invalid();
    const grantType = form.get("grant_type");
    const requestedScope = form.get("scope");
    if (typeof requestedScope === "string" && !requestedScope.split(/\s+/).includes("mcp:tools")) return invalid();
    let client: GrokClient | null;
    let codeCreatedAt: Date | undefined;
    let epoch: AuthorizationEpoch | null = null;
    if (grantType === "authorization_code") {
      const code = form.get("code"); if (typeof code !== "string" || code.length > 512) return invalid();
      const verification = await getDatabase().collection("verification").findOne({ identifier: digest(code) });
      if (!verification || !(verification.createdAt instanceof Date)) return invalid();
      codeCreatedAt = verification.createdAt;
      const stored = JSON.parse(verification.value);
      if (stored.type !== "authorization_code" || typeof stored.userId !== "string" || typeof stored.query?.client_id !== "string") return invalid();
      client = await activeClient(stored.query.client_id, stored.userId);
    } else if (grantType === "refresh_token") {
      client = await authenticatedClient(buffered, form);
      const token = form.get("refresh_token");
      if (!client || typeof token !== "string" || token.length > 4096) return invalid();
      const bindings = getDatabase().collection<RefreshBinding>("grok_refresh_bindings");
      const binding = await bindings.findOne({ _id: digest(token), ownerId: client._id, clientId: client.clientId, generation: client.generation });
      if (!binding) return invalid();
      epoch = await authorizationEpoch(client._id);
      if (!epoch) return invalid();
      const claimed = await bindings.updateOne({ _id: binding._id, used: { $ne: true } }, { $set: { used: true } });
      if (!claimed.modifiedCount) { await revokeGrant(client); return invalid(); }
    } else return invalid();
    if (!client) return invalid();
    epoch ??= await authorizationEpoch(client._id);
    if (!epoch || (codeCreatedAt && epoch.revokedAt && codeCreatedAt <= epoch.revokedAt)) return invalid();
    const response = await toNextJsHandler(getGrokAuth()).POST(withBasicClientAuth(buffered, form));
    if (!response.ok) return response;
    if (!await activeClient(client.clientId, client._id)) return invalid();
    const result = await response.clone().json();
    if (typeof result.access_token !== "string") return invalid();
    const payload = JSON.parse(Buffer.from(result.access_token.split(".")[1], "base64url").toString("utf8"));
    if (payload.sub !== client._id || payload.azp !== client.clientId || !Number.isInteger(payload.iat) || !Number.isInteger(payload.exp)) return invalid();
    const grantedScope = typeof result.scope === "string" ? result.scope : payload.scope;
    if (typeof grantedScope !== "string" || !grantedScope.split(/\s+/).includes("mcp:tools")) return invalid();
    const db = getDatabase();
    const session = getMongoClient().startSession();
    try {
      const current = client;
      await session.withTransaction(async () => {
        const checked = await db.collection<AuthorizationEpoch>("grok_authorization_epochs").updateOne({ _id: current._id, epoch: epoch.epoch }, { $set: { checkedAt: new Date() } }, { session });
        const registered = await db.collection<GrokClient>("grok_oauth_clients").findOne({ _id: current._id, clientId: current.clientId, generation: current.generation }, { session });
        const connection = await db.collection<{ _id: string; generation: string }>("grok_connections").findOne({ _id: current._id, generation: current.generation }, { session });
        if (!checked.matchedCount || !registered || !connection) throw new Error("Authorization revoked");
        await db.collection<{ _id: string; clientId: string; generation: string; tokenIssuedAt: number; tokenHash: string; expiresAt: Date }>("grok_mcp_bindings").replaceOne({ _id: current._id }, { clientId: current.clientId, generation: current.generation, tokenIssuedAt: payload.iat, tokenHash: digest(result.access_token), expiresAt: new Date(payload.exp * 1000) }, { upsert: true, session });
        if (typeof result.refresh_token === "string") {
          await db.collection<RefreshBinding>("grok_refresh_bindings").insertOne({ _id: digest(result.refresh_token), ownerId: current._id, clientId: current.clientId, generation: current.generation }, { session });
          await db.collection<{ _id: string; clientId: string; generation: string }>("grok_persistent_grants").replaceOne({ _id: current._id }, { clientId: current.clientId, generation: current.generation }, { upsert: true, session });
        }
      });
    } finally { await session.endSession(); }
    return response;
  } catch { return invalid(); }
}
