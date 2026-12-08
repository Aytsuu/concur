import { ObjectId } from "mongodb";
import { OPENBOT_CLIENT_ID } from "./openbot-policy.mjs";

// Remove legacy expirations only from grants that are still valid.  The
// transaction conflicts with disconnect/rotation rather than reviving them.
export async function migrateOpenBotRefreshGrants(db, client, now = new Date()) {
  const bindings = db.collection("openbot_refresh_bindings");
  const cursor = bindings.find({ expiresAt: { $gt: now } }, { projection: { _id: 1, ownerId: 1, generation: 1 } });
  for await (const candidate of cursor) {
    const session = client.startSession();
    try {
      await session.withTransaction(async () => {
        const query = { _id: candidate._id, ownerId: candidate.ownerId, generation: candidate.generation, expiresAt: { $gt: now } };
        const binding = await bindings.findOne(query, { session });
        if (!binding) return;
        const grant = await db.collection("openbot_oauth_grants").findOne({ _id: binding.ownerId, generation: binding.generation, active: true }, { session });
        if (!grant) return;
        const ids = ObjectId.isValid(binding.ownerId) && /^[a-f\d]{24}$/i.test(binding.ownerId)
          ? [binding.ownerId, new ObjectId(binding.ownerId)] : [binding.ownerId];
        const consent = await db.collection("oauthConsent").findOne({ userId: { $in: ids }, clientId: OPENBOT_CLIENT_ID, scopes: "mcp:tools" }, { session });
        if (!consent) return;
        if (!binding.used) {
          const token = await db.collection("oauthRefreshToken").updateOne({
            token: binding._id, clientId: OPENBOT_CLIENT_ID, userId: { $in: ids },
            expiresAt: { $gt: now }, revoked: null,
          }, { $unset: { expiresAt: "" } }, { session });
          if (!token.modifiedCount) return;
        }
        await bindings.updateOne(query, { $unset: { expiresAt: "" } }, { session });
      });
    } finally { await session.endSession(); }
  }
}
