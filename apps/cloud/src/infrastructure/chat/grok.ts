import "server-only";
import { randomUUID } from "node:crypto";
import { getDatabase } from "@/infrastructure/database/mongodb";
import { encryptSecret } from "@/infrastructure/delivery/webhook.mjs";
import { validateGrokConfiguration } from "@/infrastructure/delivery/grok-webhook.mjs";
import { grokAuthorized } from "@/infrastructure/delivery/grok-authorization.mjs";

export type GrokConnection = { _id: string; encryptedUrl: string; encryptedKey: string; generation: string; createdAt: Date; updatedAt: Date };

export async function grokState(owner: string) {
  const db = getDatabase();
  const connection = await db.collection<GrokConnection>("grok_connections").findOne({ _id: owner });
  return { configured: !!connection, replyAuthorized: !!connection && await grokAuthorized(db, owner, connection.generation) };
}

export async function saveGrok(owner: string, url: string, key: string) {
  const normalized = validateGrokConfiguration(url, key).href;
  const now = new Date();
  const collection = getDatabase().collection<GrokConnection>("grok_connections");
  await collection.updateOne({ _id: owner }, { $set: { encryptedUrl: encryptSecret(normalized), encryptedKey: encryptSecret(key), generation: randomUUID(), updatedAt: now }, $setOnInsert: { createdAt: now } }, { upsert: true });
}
