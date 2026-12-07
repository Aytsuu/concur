import { getAuth } from "@/infrastructure/auth/auth";
import { getGrokAuth } from "@/infrastructure/auth/grok-auth";
import { getOpenBotAuth } from "@/infrastructure/auth/openbot-auth";

export const runtime = "nodejs";

const grokDiscovery = new Set([
  "/.well-known/oauth-protected-resource/mcp/grok",
  "/.well-known/oauth-authorization-server/api/grok-auth",
]);

export function GET(request: Request) {
  const path = new URL(request.url).pathname.replace(/\/+$/, "") || "/";
  if (path === "/.well-known/oauth-protected-resource/mcp/openbot" || path === "/.well-known/oauth-authorization-server/api/openbot-auth") return getOpenBotAuth().handler(request);
  return (grokDiscovery.has(path) ? getGrokAuth() : getAuth()).handler(request);
}
