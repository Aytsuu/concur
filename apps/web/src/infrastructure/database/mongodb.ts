import "server-only";
import { MongoClient } from "mongodb";

let client: MongoClient | undefined;

/** Reuse the driver's pool in each server instance. MongoClient connects lazily. */
export function getMongoClient(): MongoClient {
  if (!client) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is required");
    client = new MongoClient(uri);
  }
  return client;
}

export function getDatabase() {
  const database = process.env.MONGODB_DATABASE;
  if (!database) throw new Error("MONGODB_DATABASE is required");
  return getMongoClient().db(database);
}
