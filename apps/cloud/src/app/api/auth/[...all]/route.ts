import { toNextJsHandler } from "better-auth/next-js";
import { createHash } from "node:crypto";
import { getAuth } from "@/infrastructure/auth/auth";
import { getDatabase } from "@/infrastructure/database/mongodb";
import { authorizationCodeRevoked, waitPastRecentRevocation } from "@/infrastructure/auth/revocation";

export const runtime = "nodejs";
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
      for (const field of ["grant_type", "code", "client_id", "client_assertion_type", "client_assertion", "redirect_uri", "code_verifier"]) {
        if (form.getAll(field).length > 1) return Response.json({ error: "invalid_request" }, { status: 400 });
      }
      if (form.get("client_assertion_type") !== "urn:ietf:params:oauth:client-assertion-type:jwt-bearer" || typeof form.get("client_assertion") !== "string") {
        return Response.json({ error: "invalid_client" }, { status: 401 });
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
