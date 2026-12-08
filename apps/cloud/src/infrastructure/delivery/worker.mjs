import { MongoClient } from "mongodb";
import { setTimeout as delay } from "node:timers/promises";
import { processOne } from "./delivery.mjs";
import { encryptSecret } from "./webhook.mjs";
import { migrateOpenBotRefreshGrants } from "../auth/openbot-refresh-migration.mjs";

const uri = process.env.MONGODB_URI;
const database = process.env.MONGODB_DATABASE;
if (!uri || !database) throw new Error("MONGODB_URI and MONGODB_DATABASE are required by the delivery worker");
if (!process.env.CONCUR_WEBHOOK_ENCRYPTION_KEY) throw new Error("CONCUR_WEBHOOK_ENCRYPTION_KEY is required by the delivery worker");
encryptSecret("worker-startup-check");

const client = new MongoClient(uri);
let running = true;
process.on("SIGINT", () => { running = false; });
process.on("SIGTERM", () => { running = false; });

try {
  await client.connect();
  const db = client.db(database);
  await migrateOpenBotRefreshGrants(db, client);
  await db.collection("chat_outbox").createIndex({ status: 1, nextAttemptAt: 1, createdAt: 1 });
  await db.collection("chat_outbox").createIndex({ status: 1, leaseUntil: 1 });
  while (running) {
    try {
      if (!await processOne(db)) await delay(1000);
    } catch {
      console.error("Delivery worker failed to process an event; retrying.");
      await delay(5000);
    }
  }
} finally {
  await client.close();
}
