import { createHash } from "node:crypto";

export const OPENBOT_CLIENT_ID = "https://openbot.run/oauth/mcp-client.json";

export function digestToken(token) {
  return createHash("sha256").update(token).digest("base64url");
}

export function canExchangeCode(grant, createdAt) {
  return createdAt instanceof Date && (!grant?.revokedAt || createdAt > grant.revokedAt);
}

export function validateTokenClaims(claims, ownerId) {
  return Boolean(claims && claims.sub === ownerId && claims.azp === OPENBOT_CLIENT_ID &&
    typeof claims.jti === "string" && claims.jti.length > 0 && Number.isInteger(claims.iat) &&
    Number.isInteger(claims.exp) && claims.exp > claims.iat);
}

export function forceConsent(prompt) {
  const values = typeof prompt === "string" ? prompt.split(/\s+/).filter(Boolean) : [];
  if (values.includes("none")) return null;
  return values.includes("consent") ? values.join(" ") : [...values, "consent"].join(" ");
}
