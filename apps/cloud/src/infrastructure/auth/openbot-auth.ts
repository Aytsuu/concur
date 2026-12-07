import "server-only";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth/minimal";
import { bearer, jwt } from "better-auth/plugins";
import { mcp } from "@better-auth/mcp";
import { cimd } from "@better-auth/cimd";
import { fetchClientMetadataResource } from "@better-auth/cimd/node";
import { getDatabase, getMongoClient } from "@/infrastructure/database/mongodb";
import { OPENBOT_CLIENT_ID } from "@/infrastructure/auth/openbot-policy.mjs";

function createOpenBotAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = process.env.BETTER_AUTH_URL;
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!secret || secret.length < 32 || !baseURL || !clientId || !clientSecret) throw new Error("OpenBot authentication is not configured");
  const url = new URL(baseURL);
  if ((url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw new Error("Invalid cloud origin");
  return betterAuth({
    secret, baseURL: url.origin, basePath: "/api/openbot-auth", disabledPaths: ["/token"],
    database: mongodbAdapter(getDatabase(), { client: getMongoClient() }),
    emailAndPassword: { enabled: false }, socialProviders: { google: { clientId, clientSecret } },
    session: { expiresIn: 60 * 60 * 24 * 400, updateAge: 60 * 60 * 24 }, account: { encryptOAuthTokens: true },
    plugins: [bearer(), jwt({ disableSettingJwtHeader: true, jwt: { issuer: `${url.origin}/api/openbot-auth` } }), mcp({
      loginPage: "/auth/openbot/login", consentPage: "/auth/openbot/consent", resource: `${url.origin}/mcp/openbot`,
      scopes: ["openid", "profile", "offline_access", "mcp:tools"], grantTypes: ["authorization_code", "refresh_token"],
      accessTokenExpiresIn: 60 * 60, refreshTokenExpiresIn: 60 * 60 * 24 * 30,
      refreshTokenReuseInterval: 0, advertisedMetadata: { token_endpoint_auth_methods_supported: ["none"] },
    }), cimd({ fetchClientMetadataResource, metadataProfile: "mcp-2026-07-28", isMetadataDocumentUrlAllowed: (id) => id === OPENBOT_CLIENT_ID })],
    rateLimit: { enabled: true, storage: "database" },
  });
}
let auth: ReturnType<typeof createOpenBotAuth> | undefined;
export function getOpenBotAuth() { return (auth ??= createOpenBotAuth()); }
