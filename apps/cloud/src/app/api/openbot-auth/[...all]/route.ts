import { toNextJsHandler } from "better-auth/next-js";
import { randomUUID } from "node:crypto";
import { getOpenBotAuth } from "@/infrastructure/auth/openbot-auth";
import { canExchangeCode, digestToken, forceConsent, OPENBOT_CLIENT_ID, validateTokenClaims } from "@/infrastructure/auth/openbot-policy.mjs";
import { revokeOpenBotGrant, type OpenBotAccessBinding, type OpenBotGrant, type OpenBotRefreshBinding } from "@/infrastructure/auth/openbot";
import { getDatabase, getMongoClient } from "@/infrastructure/database/mongodb";
import { migrateOpenBotRefreshGrants } from "@/infrastructure/auth/openbot-refresh-migration.mjs";

export const runtime = "nodejs";
const invalid = () => Response.json({ error: "invalid_grant" }, { status: 400 });
const callback = "http://127.0.0.1:28417/mcp-auth";
let tokenIndexes: Promise<unknown> | undefined;
let refreshMigration: Promise<void> | undefined;

async function ensureTokenIndexes() {
  const db = getDatabase();
  tokenIndexes ??= Promise.all([
    db.collection("openbot_access_bindings").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("openbot_refresh_bindings").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]).catch((error: unknown) => { tokenIndexes = undefined; throw error; });
  await tokenIndexes;
}

async function waitPastRecentRevocation() {
  const second = Math.floor(Date.now() / 1000);
  const recent = await getDatabase().collection<OpenBotGrant>("openbot_oauth_grants").findOne({ revokedAt: { $gte: new Date(second * 1000) } });
  if (recent) {
    const delay = (second + 1) * 1000 - Date.now() + 5;
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (url.pathname.endsWith("/oauth2/authorize")) {
    if (url.searchParams.get("client_id") !== OPENBOT_CLIENT_ID || url.searchParams.get("redirect_uri") !== callback || url.searchParams.get("code_challenge_method") !== "S256") return invalid();
    const prompt = forceConsent(url.searchParams.get("prompt"));
    if (!prompt) return invalid();
    url.searchParams.set("prompt", prompt);
    request = new Request(url, request);
  }
  return toNextJsHandler(getOpenBotAuth()).GET(request);
}

async function readBody(request: Request) {
  if (!request.body || request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/x-www-form-urlencoded") return null;
  const reader = request.body.getReader(); const chunks: Uint8Array[] = []; let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 16384) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const headers = new Headers(request.headers); headers.delete("content-length");
  return new Request(request.url, { method: "POST", headers, body: Buffer.concat(chunks) });
}

async function getCodeGrant(code: string) {
  const db = getDatabase();
  const verification = await db.collection("verification").findOne({ identifier: digestToken(code) });
  if (!verification || !(verification.createdAt instanceof Date)) return null;
  const stored = JSON.parse(verification.value);
  if (stored.type !== "authorization_code" || stored.query?.client_id !== OPENBOT_CLIENT_ID || typeof stored.userId !== "string") return null;
  const grants = db.collection<OpenBotGrant>("openbot_oauth_grants");
  let grant = await grants.findOne({ _id: stored.userId });
  if (!canExchangeCode(grant, verification.createdAt)) return null;
  if (!grant) {
    try { await grants.insertOne({ _id: stored.userId, generation: randomUUID(), active: false }); }
    catch { /* Another request created or revoked the grant; inspect its value below. */ }
    grant = await grants.findOne({ _id: stored.userId });
  }
  if (!grant || !canExchangeCode(grant, verification.createdAt)) return null;
  return { ownerId: stored.userId as string, generation: grant.generation, codeCreatedAt: verification.createdAt };
}

async function getRefreshGrant(token: string) {
  const db = getDatabase();
  refreshMigration ??= migrateOpenBotRefreshGrants(db, getMongoClient()).catch((error: unknown) => { refreshMigration = undefined; throw error; });
  await refreshMigration;
  const binding = await db.collection<OpenBotRefreshBinding>("openbot_refresh_bindings").findOne({ _id: digestToken(token) });
  if (!binding) return null;
  const grant = await db.collection<OpenBotGrant>("openbot_oauth_grants").findOne({ _id: binding.ownerId, generation: binding.generation, active: true });
  if (!grant) return null;
  const claimed = await db.collection<OpenBotRefreshBinding>("openbot_refresh_bindings").updateOne({ _id: binding._id, used: { $ne: true } }, { $set: { used: true } });
  if (!claimed.modifiedCount) {
    const session = getMongoClient().startSession();
    try { await session.withTransaction(() => revokeOpenBotGrant(binding.ownerId, session, binding.generation)); }
    finally { await session.endSession(); }
    return null;
  }
  return { ownerId: binding.ownerId, generation: binding.generation, codeCreatedAt: undefined };
}

export async function POST(request: Request) {
  const path = new URL(request.url).pathname;
  if (path.endsWith("/oauth2/revoke")) {
    try {
      const buffered = await readBody(request);
      if (!buffered) return invalid();
      const form = await buffered.clone().formData();
      const token = form.get("token");
      if (form.get("client_id") !== OPENBOT_CLIENT_ID || form.getAll("token").length !== 1 || form.getAll("client_id").length !== 1 || typeof token !== "string" || token.length > 4096) return invalid();
      const hash = digestToken(token);
      const db = getDatabase();
      const binding = await db.collection<OpenBotRefreshBinding>("openbot_refresh_bindings").findOne({ _id: hash }) ?? await db.collection<OpenBotAccessBinding>("openbot_access_bindings").findOne({ tokenHash: hash });
      if (binding) {
        const session = getMongoClient().startSession();
        try { await session.withTransaction(() => revokeOpenBotGrant(binding.ownerId, session, binding.generation)); }
        finally { await session.endSession(); }
      }
      return new Response(null, { status: 200, headers: { "Cache-Control": "no-store" } });
    } catch { return invalid(); }
  }
  if (!path.endsWith("/oauth2/token")) {
    // Better Auth timestamps authorization codes at whole-second precision.
    if (path.endsWith("/oauth2/consent")) await waitPastRecentRevocation();
    return toNextJsHandler(getOpenBotAuth()).POST(request);
  }
  try {
    const buffered = await readBody(request);
    if (!buffered) return invalid();
    const form = await buffered.clone().formData();
    for (const name of ["grant_type", "code", "client_id", "redirect_uri", "code_verifier", "refresh_token", "resource"]) if (form.getAll(name).length > 1) return invalid();
    if (form.get("client_id") !== OPENBOT_CLIENT_ID || request.headers.has("authorization")) return invalid();
    const kind = form.get("grant_type");
    const credential = form.get(kind === "authorization_code" ? "code" : "refresh_token");
    if ((kind !== "authorization_code" && kind !== "refresh_token") || typeof credential !== "string" || credential.length > 4096) return invalid();
    const binding = kind === "authorization_code" ? await getCodeGrant(credential) : await getRefreshGrant(credential);
    if (!binding) return invalid();
    const response = await toNextJsHandler(getOpenBotAuth()).POST(buffered);
    if (!response.ok) return response;
    const result = await response.clone().json();
    if (typeof result.access_token !== "string") return invalid();
    const claims = JSON.parse(Buffer.from(result.access_token.split(".")[1], "base64url").toString("utf8"));
    if (!validateTokenClaims(claims, binding.ownerId)) return invalid();
    const db = getDatabase();
    await ensureTokenIndexes();
    const grants = db.collection<OpenBotGrant>("openbot_oauth_grants");
    const match = { _id: binding.ownerId, generation: binding.generation, ...(binding.codeCreatedAt ? { $or: [{ revokedAt: { $exists: false } }, { revokedAt: { $lt: binding.codeCreatedAt } }] } : { active: true }) };
    const session = getMongoClient().startSession();
    try {
      await session.withTransaction(async () => {
        const activated = await grants.updateOne(match, { $set: { active: true } }, { session });
        if (!activated.matchedCount) throw new Error("Authorization revoked");
        await db.collection<OpenBotAccessBinding>("openbot_access_bindings").insertOne({ _id: claims.jti, tokenHash: digestToken(result.access_token), ownerId: binding.ownerId, generation: binding.generation, expiresAt: new Date(claims.exp * 1000) }, { session });
        if (typeof result.refresh_token === "string") await db.collection<OpenBotRefreshBinding>("openbot_refresh_bindings").insertOne({ _id: digestToken(result.refresh_token), ownerId: binding.ownerId, generation: binding.generation }, { session });
        if (kind === "authorization_code") {
          await db.collection<{ _id: string; authorizationGeneration: string; generation: string; updatedAt: Date }>("openbot_connections").updateOne(
            { _id: binding.ownerId, authorizationGeneration: { $ne: binding.generation } },
            { $set: { authorizationGeneration: binding.generation, generation: randomUUID(), updatedAt: new Date() } },
            { session },
          );
        }
      });
    } finally { await session.endSession(); }
    // Retain the old binding: replay must reach the provider so it can revoke
    // the entire refresh-token family. Disconnect changes the generation.
    if (!await grants.findOne({ _id: binding.ownerId, generation: binding.generation, active: true })) return invalid();
    return response;
  } catch { return invalid(); }
}
