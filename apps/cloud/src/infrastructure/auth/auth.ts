import "server-only";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth/minimal";
import { getDatabase, getMongoClient } from "@/infrastructure/database/mongodb";

function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = process.env.BETTER_AUTH_URL;
  if (!secret || secret.length < 32) throw new Error("BETTER_AUTH_SECRET must be at least 32 characters");
  if (!baseURL) throw new Error("BETTER_AUTH_URL is required");
  const url = new URL(baseURL);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1"))) {
    throw new Error("BETTER_AUTH_URL must use HTTPS outside localhost");
  }
  return betterAuth({
    secret,
    baseURL,
    database: mongodbAdapter(getDatabase(), { client: getMongoClient() }),
    emailAndPassword: { enabled: true },
    rateLimit: { enabled: true, storage: "database" },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;
export function getAuth() {
  return (auth ??= createAuth());
}
