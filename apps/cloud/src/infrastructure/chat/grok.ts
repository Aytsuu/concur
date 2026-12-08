import "server-only";
import { randomUUID } from "node:crypto";
import { getDatabase, getMongoClient } from "@/infrastructure/database/mongodb";
import { encryptSecret } from "@/infrastructure/delivery/webhook.mjs";
import { validateGrokConfiguration } from "@/infrastructure/delivery/grok-webhook.mjs";
import { grokAuthorized } from "@/infrastructure/delivery/grok-authorization.mjs";

export type GrokConnection = { _id: string; encryptedUrl: string; encryptedKey: string; generation: string; createdAt: Date; updatedAt: Date };

export async function grokState(owner: string) {
  const db = getDatabase();
  const connection = await db.collection<GrokConnection>("grok_connections").findOne({ _id: owner });
  const client = await db.collection<{ _id: string }>("grok_oauth_clients").findOne({ _id: owner }, { projection: { _id: 1 } });
  return { configured: !!connection, clientConfigured: !!client, replyAuthorized: !!connection && await grokAuthorized(db, owner, connection.generation) };
}

export async function saveGrok(owner: string, url: string, key: string) {
  const normalized = validateGrokConfiguration(url, key).href;
  const now = new Date();
  const generation = randomUUID();
  const encryptedUrl = encryptSecret(normalized);
  const encryptedKey = encryptSecret(key);
  const db = getDatabase();
  const session = getMongoClient().startSession();
  try {
    await session.withTransaction(async () => {
      const collection = db.collection<GrokConnection>("grok_connections");
      const previous = await collection.findOne({ _id: owner }, { session });
      await collection.updateOne({ _id: owner }, { $set: { encryptedUrl, encryptedKey, generation, updatedAt: now }, $setOnInsert: { createdAt: now } }, { upsert: true, session });
      if (!previous) return;
      // Routine updates invalidate queued deliveries but retain the same connector and grants.
      for (const name of ["grok_oauth_clients", "grok_mcp_bindings", "grok_persistent_grants"]) {
        await db.collection<{ _id: string; generation: string }>(name).updateOne({ _id: owner, generation: previous.generation }, { $set: { generation } }, { session });
      }
      await db.collection<{ ownerId: string; generation: string }>("grok_refresh_bindings").updateMany({ ownerId: owner, generation: previous.generation }, { $set: { generation } }, { session });
    });
  } finally { await session.endSession(); }
}
