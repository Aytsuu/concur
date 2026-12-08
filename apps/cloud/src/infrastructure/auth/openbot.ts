import "server-only";
import { randomUUID } from "node:crypto";
import { ObjectId, type ClientSession } from "mongodb";
import { getDatabase } from "@/infrastructure/database/mongodb";
import { OPENBOT_CLIENT_ID } from "@/infrastructure/auth/openbot-policy.mjs";
import { openBotAuthorized as authorized } from "@/infrastructure/delivery/openbot-authorization.mjs";

export type OpenBotGrant = { _id: string; generation: string; active: boolean; revokedAt?: Date };
export type OpenBotAccessBinding = { _id: string; tokenHash: string; ownerId: string; generation: string; expiresAt: Date };
export type OpenBotRefreshBinding = { _id: string; ownerId: string; generation: string; used?: boolean; expiresAt?: Date };

export async function openBotAuthorized(ownerId: string, session?: ClientSession) {
  return authorized(getDatabase(), ownerId, session);
}

export async function revokeOpenBotGrant(ownerId: string, session?: ClientSession, expectedGeneration?: string) {
  const db = getDatabase();
  const userIds = ObjectId.isValid(ownerId) && /^[a-f\d]{24}$/i.test(ownerId) ? [ownerId, new ObjectId(ownerId)] : [ownerId];
  const changed = await db.collection<OpenBotGrant>("openbot_oauth_grants").updateOne({ _id: ownerId, ...(expectedGeneration ? { generation: expectedGeneration } : {}) }, {
    $set: { active: false, generation: randomUUID(), revokedAt: new Date() },
  }, { upsert: !expectedGeneration, session });
  if (!changed.matchedCount && !changed.upsertedCount) return false;
  await db.collection("oauthConsent").deleteMany({ userId: { $in: userIds }, clientId: OPENBOT_CLIENT_ID }, { session });
  await db.collection("oauthRefreshToken").deleteMany({ userId: { $in: userIds }, clientId: OPENBOT_CLIENT_ID }, { session });
  await db.collection<OpenBotAccessBinding>("openbot_access_bindings").deleteMany({ ownerId }, { session });
  await db.collection<OpenBotRefreshBinding>("openbot_refresh_bindings").deleteMany({ ownerId }, { session });
  return true;
}
