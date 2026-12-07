import "server-only";
import { createHash } from "node:crypto";
import { getDatabase } from "@/infrastructure/database/mongodb";

export function revocationId(ownerId: string, clientId: string): string {
  return createHash("sha256").update(JSON.stringify([ownerId, clientId])).digest("hex");
}

export type TokenRevocation = { _id: string; revokedThrough: number };

export async function waitPastRecentRevocation() {
  const now = Date.now();
  const second = Math.floor(now / 1000);
  const recent = await getDatabase().collection<TokenRevocation>("mcp_token_revocations").findOne({ revokedThrough: second });
  if (recent) {
    const remaining = (second + 1) * 1000 - Date.now() + 5;
    if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
  }
}

export async function authorizationCodeRevoked(ownerId: string, clientId: string, createdAt: Date) {
  const revocation = await getDatabase().collection<TokenRevocation>("mcp_token_revocations").findOne({ _id: revocationId(ownerId, clientId) });
  return !!revocation && Math.floor(createdAt.getTime() / 1000) <= revocation.revokedThrough;
}
