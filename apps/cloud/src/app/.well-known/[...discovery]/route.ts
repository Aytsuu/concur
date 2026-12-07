import { getAuth } from "@/infrastructure/auth/auth";
import { getGrokAuth } from "@/infrastructure/auth/grok-auth";

export const runtime = "nodejs";

const grokDiscovery = new Set([
  "/.well-known/oauth-protected-resource/mcp/grok",
  "/.well-known/oauth-authorization-server/api/grok-auth",
]);

export function GET(request: Request) {
  const path = new URL(request.url).pathname.replace(/\/+$/, "") || "/";
  return (grokDiscovery.has(path) ? getGrokAuth() : getAuth()).handler(request);
}
