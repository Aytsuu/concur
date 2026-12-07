import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { getDatabase, getMongoClient } from "@/infrastructure/database/mongodb";
import { encryptSecret } from "@/infrastructure/delivery/webhook.mjs";
import { validateOpenBotConfiguration } from "@/infrastructure/delivery/openbot-webhook.mjs";
import { openBotAuthorized } from "@/infrastructure/delivery/openbot-authorization.mjs";

type OpenBotConnection = { _id: string; encryptedUrl: string; encryptedSecret: string; generation: string; authorizationGeneration: string; createdAt: Date; updatedAt: Date };
type OpenBotSetup = { _id: string; tokenHash: string; expiresAt: Date };
const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function openBotState(ownerId: string) {
  const connection = await getDatabase().collection<OpenBotConnection>("openbot_connections").findOne({ _id: ownerId });
  return { configured: !!connection };
}

export async function createOpenBotSetup(ownerId: string) {
  const setupToken = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 15 * 60_000);
  await getDatabase().collection<OpenBotSetup>("openbot_setups").updateOne({ _id: ownerId }, { $set: { tokenHash: tokenHash(setupToken), expiresAt } }, { upsert: true });
  return { setupToken, expiresAt: expiresAt.toISOString() };
}

export async function registerOpenBotRoutine(ownerId: string, input: { url: string; secret: string; setupToken: string }) {
  const url = validateOpenBotConfiguration(input.url, input.secret).href;
  if (typeof input.setupToken !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(input.setupToken)) throw new Error("Invalid OpenBot setup token");
  const db = getDatabase();
  const session = getMongoClient().startSession();
  try {
    await session.withTransaction(async () => {
      if (!await openBotAuthorized(db, ownerId, session)) throw new Error("OpenBot authorization required");
      const grant = await db.collection<{ _id: string; active: boolean; generation: string }>("openbot_oauth_grants").findOne({ _id: ownerId, active: true }, { session });
      if (!grant) throw new Error("OpenBot authorization required");
      const setup = await db.collection<OpenBotSetup>("openbot_setups").findOneAndDelete({ _id: ownerId, tokenHash: tokenHash(input.setupToken), expiresAt: { $gt: new Date() } }, { session });
      if (!setup) throw new Error("Invalid or expired OpenBot setup token");
      const now = new Date();
      await db.collection<OpenBotConnection>("openbot_connections").updateOne({ _id: ownerId }, { $set: {
        encryptedUrl: encryptSecret(url), encryptedSecret: encryptSecret(input.secret), generation: randomUUID(), authorizationGeneration: grant.generation, updatedAt: now,
      }, $setOnInsert: { createdAt: now } }, { upsert: true, session });
    });
  } finally { await session.endSession(); }
}
