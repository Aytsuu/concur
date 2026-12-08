import { toNextJsHandler } from "better-auth/next-js";
import { createHash } from "node:crypto";
import { ObjectId } from "mongodb";
import { requireMcpAuth } from "@better-auth/mcp";
import { getAuth } from "@/infrastructure/auth/auth";
import { getDatabase, getMongoClient } from "@/infrastructure/database/mongodb";
import { authorizationCodeRevoked, revocationId, waitPastRecentRevocation } from "@/infrastructure/auth/revocation";

export const runtime = "nodejs";

async function revokeRefreshFamily(ownerId: string, clientId: string, issuedAt: Date) {
  const db = getDatabase();
  const cutoff = Math.floor(Date.now() / 1000);
  // A client-verified refresh replay is evidence that its grant is compromised.
  // Stateless JWTs must also be invalidated, not just provider database rows.
  const session = getMongoClient().startSession();
  try {
    await session.withTransaction(async () => {
      const revocations = db.collection<{ _id: string; revokedThrough: number }>("mcp_token_revocations");
      const id = revocationId(ownerId, clientId);
      const previous = await revocations.findOne({ _id: id }, { session });
      if (previous && Math.floor(issuedAt.getTime() / 1000) <= previous.revokedThrough) return;
      await revocations.updateOne({ _id: id }, { $max: { revokedThrough: cutoff } }, { upsert: true, session });
      const userIds = /^[a-f\d]{24}$/i.test(ownerId) ? [ownerId, new ObjectId(ownerId)] : [ownerId];
      await db.collection("oauthConsent").deleteMany({ userId: { $in: userIds }, clientId }, { session });
      await db.collection("oauthRefreshToken").deleteMany({ userId: { $in: userIds }, clientId }, { session });
      await db.collection("event_subscriptions").deleteMany({ ownerId, provider: "dot", clientId }, { session });
    });
  } finally { await session.endSession(); }
}

async function readBoundedRequest(request: Request) {
  if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/x-www-form-urlencoded" || !request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > 16384) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const headers = new Headers(request.headers);
  headers.delete("content-length");
  return new Request(request.url, { method: "POST", headers, body: Buffer.concat(chunks) });
}

function claimedClientId(form: FormData) {
  const value = form.get("client_id");
  if (typeof value === "string") return value;
  const assertion = form.get("client_assertion");
  if (typeof assertion !== "string" || assertion.length > 8192) return undefined;
  try {
    const claims = JSON.parse(Buffer.from(assertion.split(".")[1], "base64url").toString("utf8"));
    // This only chooses the provider path; Better Auth verifies the assertion.
    return typeof claims.iss === "string" && claims.iss === claims.sub ? claims.iss : undefined;
  } catch { return undefined; }
}

async function revokeDotToken(request: Request) {
  const buffered = await readBoundedRequest(request);
  if (!buffered) return Response.json({ error: "invalid_request" }, { status: 400 });
  const form = await buffered.clone().formData();
  for (const field of ["token", "client_id", "client_assertion", "client_assertion_type", "token_type_hint"]) {
    if (form.getAll(field).length > 1) return Response.json({ error: "invalid_request" }, { status: 400 });
  }
  const token = form.get("token");
  const clientId = claimedClientId(form);
  if (typeof token !== "string" || token.length > 4096 || typeof clientId !== "string" || clientId !== process.env.MCP_DOT_CLIENT_ID) return toNextJsHandler(getAuth()).POST(buffered);
  const digest = createHash("sha256").update(token).digest("base64url");
  const stored = await getDatabase().collection("oauthRefreshToken").findOne({ token: digest, clientId });
  let binding: { ownerId: string; issuedAt: Date } | undefined;
  if (stored?.userId && stored.createdAt instanceof Date) binding = { ownerId: String(stored.userId), issuedAt: stored.createdAt };
  if (!binding && token.split(".").length === 3) {
    const origin = process.env.BETTER_AUTH_URL;
    if (origin) {
      const resource = `${new URL(origin).origin}/mcp`;
      const verify = requireMcpAuth(getAuth(), async (_incoming, claims) => {
        if (claims.azp === clientId && typeof claims.sub === "string" && typeof claims.iat === "number" && Number.isInteger(claims.iat)) binding = { ownerId: claims.sub, issuedAt: new Date(claims.iat * 1000) };
        return new Response(null, { status: 204 });
      }, { resource, requiredScopes: ["mcp:tools"] });
      await verify(new Request(resource, { method: "POST", headers: { authorization: `Bearer ${token}` } }));
    }
  }
  // Better Auth must authenticate the client assertion before a token can
  // cause any Concur grant or subscription to be invalidated.
  const response = await toNextJsHandler(getAuth()).POST(buffered);
  const unsupported = !response.ok && binding ? await response.clone().json().catch(() => null) : null;
  // The provider authenticates the client but cannot revoke its own JWTs.
  // A separately verified Dot JWT can be revoked through Concur's grant marker.
  if (binding && (response.ok || unsupported?.error === "unsupported_token_type")) {
    await revokeRefreshFamily(binding.ownerId, clientId, binding.issuedAt);
    if (!response.ok) return new Response(null, { status: 200, headers: { "Cache-Control": "no-store" } });
  }
  return response;
}
export async function GET(request: Request) {
  const url = new URL(request.url);
  if (url.pathname.endsWith("/oauth2/authorize")) {
    await waitPastRecentRevocation();
    // A previous browser session and consent may otherwise send the user
    // straight back to the assistant without an opportunity to review access.
    // Preserve prompt=none, whose silent OAuth semantics must not be changed.
    const prompt = url.searchParams.get("prompt")?.split(/\s+/).filter(Boolean) ?? [];
    if (!prompt.includes("none") && !prompt.includes("consent")) {
      url.searchParams.set("prompt", [...prompt, "consent"].join(" "));
      request = new Request(url, request);
    }
  }
  return toNextJsHandler(getAuth()).GET(request);
}
export async function POST(request: Request) {
  if (new URL(request.url).pathname.endsWith("/oauth2/revoke")) {
    try { return await revokeDotToken(request); }
    catch { return Response.json({ error: "invalid_request" }, { status: 400 }); }
  }
  // A public client ID alone cannot authenticate a provider. Require a signed
  // assertion before Better Auth validates it against the client's CIMD keys.
  if (new URL(request.url).pathname.endsWith("/oauth2/token")) {
    if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/x-www-form-urlencoded") return Response.json({ error: "invalid_request" }, { status: 400 });
    if (Number(request.headers.get("content-length") || 0) > 16384) return new Response("Request too large", { status: 413 });
    try {
      if (!request.body) return Response.json({ error: "invalid_request" }, { status: 400 });
      const reader = request.body.getReader();
      const chunks: Uint8Array[] = [];
      let length = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > 16384) { await reader.cancel(); return new Response("Request too large", { status: 413 }); }
        chunks.push(value);
      }
      const headers = new Headers(request.headers);
      headers.delete("content-length");
      const buffered = new Request(request.url, { method: "POST", headers, body: Buffer.concat(chunks) });
      const form = await buffered.clone().formData();
      for (const field of ["grant_type", "code", "refresh_token", "client_id", "client_assertion_type", "client_assertion", "redirect_uri", "code_verifier", "resource", "scope"]) {
        if (form.getAll(field).length > 1) return Response.json({ error: "invalid_request" }, { status: 400 });
      }
      if (form.get("client_assertion_type") !== "urn:ietf:params:oauth:client-assertion-type:jwt-bearer" || typeof form.get("client_assertion") !== "string") {
        return Response.json({ error: "invalid_client" }, { status: 401 });
      }
      if (form.get("grant_type") === "refresh_token") {
        const refreshToken = form.get("refresh_token");
        const clientId = claimedClientId(form);
        if (typeof refreshToken !== "string" || !refreshToken || refreshToken.length > 4096 || typeof clientId !== "string" || clientId !== process.env.MCP_DOT_CLIENT_ID) return Response.json({ error: "invalid_grant" }, { status: 400 });
        const hash = createHash("sha256").update(refreshToken).digest("base64url");
        const token = await getDatabase().collection("oauthRefreshToken").findOne({ token: hash, clientId });
        if (!token || !(token.createdAt instanceof Date) || !token.userId) return Response.json({ error: "invalid_grant" }, { status: 400 });
        const ownerId = String(token.userId);
        const isRevoked = () => authorizationCodeRevoked(ownerId, clientId, token.createdAt);
        if (await isRevoked()) return Response.json({ error: "invalid_grant" }, { status: 400 });
        const response = await toNextJsHandler(getAuth()).POST(buffered);
        if (response.ok && await isRevoked()) return Response.json({ error: "invalid_grant" }, { status: 400 });
        if (!response.ok) {
          const body = await response.clone().json().catch(() => null);
          // The provider validates the signed assertion before reporting an
          // invalid grant. Only a proven replay can revoke the JWT family.
          if (body?.error === "invalid_grant") {
            const current = await getDatabase().collection("oauthRefreshToken").findOne({ token: hash, clientId });
            // A concurrent winner may rotate it after our first read; the
            // provider can also remove the family before returning the error.
            if (token.revoked || !current || current.revoked) await revokeRefreshFamily(ownerId, clientId, token.createdAt);
          }
        }
        return response;
      }
      if (form.get("grant_type") !== "authorization_code") return Response.json({ error: "unsupported_grant_type" }, { status: 400 });
      const code = form.get("code");
      if (typeof code !== "string" || code.length > 512) return Response.json({ error: "invalid_grant" }, { status: 400 });
      // Better Auth stores authorization-code identifiers as SHA-256 base64url.
      const identifier = createHash("sha256").update(code).digest("base64url");
      const verification = await getDatabase().collection("verification").findOne({ identifier });
      if (!verification || !(verification.createdAt instanceof Date)) return Response.json({ error: "invalid_grant" }, { status: 400 });
      const stored = JSON.parse(verification.value);
      if (stored.type !== "authorization_code" || typeof stored.userId !== "string" || typeof stored.query?.client_id !== "string") return Response.json({ error: "invalid_grant" }, { status: 400 });
      const isRevoked = () => authorizationCodeRevoked(stored.userId, stored.query.client_id, verification.createdAt);
      if (await isRevoked()) return Response.json({ error: "invalid_grant" }, { status: 400 });
      await waitPastRecentRevocation();
      const response = await toNextJsHandler(getAuth()).POST(buffered);
      // Recheck after exchange: disconnect may have raced with token issuance.
      if (response.ok && await isRevoked()) return Response.json({ error: "invalid_grant" }, { status: 400 });
      return response;
    } catch { return Response.json({ error: "invalid_request" }, { status: 400 }); }
  }
  if (new URL(request.url).pathname.endsWith("/oauth2/consent")) await waitPastRecentRevocation();
  return toNextJsHandler(getAuth()).POST(request);
}
