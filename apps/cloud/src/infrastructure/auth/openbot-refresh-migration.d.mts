import type { Db, MongoClient } from "mongodb";
export function migrateOpenBotRefreshGrants(db: Db, client: MongoClient, now?: Date): Promise<void>;
