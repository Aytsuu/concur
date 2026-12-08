import "server-only";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth/minimal";
import { bearer, jwt } from "better-auth/plugins";
import { mcp } from "@better-auth/mcp";
import { getDatabase, getMongoClient } from "@/infrastructure/database/mongodb";

function createGrokAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = process.env.BETTER_AUTH_URL;
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!secret || secret.length < 32 || !baseURL || !clientId || !clientSecret) throw new Error("Grok authentication is not configured");
  const url = new URL(baseURL);
  if ((url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw new Error("Invalid cloud origin");
  return betterAuth({
    secret,
    baseURL: url.origin,
    basePath: "/api/grok-auth",
    disabledPaths: ["/token"],
    database: mongodbAdapter(getDatabase(), { client: getMongoClient() }),
    emailAndPassword: { enabled: false },
    socialProviders: { google: { clientId, clientSecret } },
    session: { expiresIn: 60 * 60 * 24 * 400, updateAge: 60 * 60 * 24 },
    account: { encryptOAuthTokens: true },
    plugins: [bearer(), jwt({ disableSettingJwtHeader: true, jwt: { issuer: `${url.origin}/api/grok-auth` } }), mcp({
      loginPage: "/auth/grok/login",
      consentPage: "/auth/grok/consent",
      resource: `${url.origin}/mcp/grok`,
      scopes: ["openid", "profile", "offline_access", "mcp:tools"],
      grantTypes: ["authorization_code", "refresh_token"],
      accessTokenExpiresIn: 24 * 60 * 60,
      refreshTokenExpiresIn: null,
      refreshTokenReuseInterval: 0,
      advertisedMetadata: { token_endpoint_auth_methods_supported: ["client_secret_basic", "client_secret_post"] },
    })],
    rateLimit: { enabled: true, storage: "database" },
  });
}
let auth: ReturnType<typeof createGrokAuth> | undefined;
export function getGrokAuth() { return (auth ??= createGrokAuth()); }
