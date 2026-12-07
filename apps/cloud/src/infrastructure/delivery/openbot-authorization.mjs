import { ObjectId } from "mongodb";
import { OPENBOT_CLIENT_ID } from "../auth/openbot-policy.mjs";

export async function openBotAuthorized(db, ownerId, session) {
  const grant = await db.collection("openbot_oauth_grants").findOne({ _id: ownerId, active: true }, { session });
  if (!grant) return false;
  const userIds = ObjectId.isValid(ownerId) && /^[a-f\d]{24}$/i.test(ownerId) ? [ownerId, new ObjectId(ownerId)] : [ownerId];
  return Boolean(await db.collection("oauthConsent").findOne({ userId: { $in: userIds }, clientId: OPENBOT_CLIENT_ID, scopes: "mcp:tools" }, { session }));
}
