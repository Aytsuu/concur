import "server-only";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth/minimal";
import { bearer } from "better-auth/plugins";
import { tauri } from "tauri-plugin-better-auth";
import { getDatabase, getMongoClient } from "@/infrastructure/database/mongodb";

function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = process.env.BETTER_AUTH_URL;
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!secret || secret.length < 32) throw new Error("BETTER_AUTH_SECRET must be at least 32 characters");
  if (!baseURL) throw new Error("BETTER_AUTH_URL is required");
  if (!clientId || !clientSecret) throw new Error("Google OAuth credentials are required");
  const url = new URL(baseURL);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1"))) {
    throw new Error("BETTER_AUTH_URL must use HTTPS outside localhost");
  }
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("BETTER_AUTH_URL must be an origin without credentials, a path, query, or fragment");
  }
  return betterAuth({
    secret,
    baseURL: url.origin,
    database: mongodbAdapter(getDatabase(), { client: getMongoClient() }),
    emailAndPassword: { enabled: false },
    socialProviders: { google: { clientId, clientSecret } },
    session: { expiresIn: 60 * 60 * 24 * 400, updateAge: 60 * 60 * 24 },
    account: { encryptOAuthTokens: true },
    plugins: [bearer(), tauri({ clientID: "com.concur.desktop", authorizeOrigins: [url.origin] })],
    rateLimit: { enabled: true, storage: "database" },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;
export function getAuth() {
  return (auth ??= createAuth());
}
