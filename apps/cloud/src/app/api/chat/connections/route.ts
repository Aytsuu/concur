import { listConnections } from "@/infrastructure/chat/chat";
import { finishDisconnect } from "@/infrastructure/chat/disconnect-cleanup.mjs";
import { failure, json, ownerFor, rateAllowed } from "@/infrastructure/chat/http";
import { getDatabase, getMongoClient } from "@/infrastructure/database/mongodb";
import { ObjectId } from "mongodb";
import { revocationId, type TokenRevocation } from "@/infrastructure/auth/revocation";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const owner = await ownerFor(request);
    if (!owner) return json({ error: "Unauthorized" }, 401);
    if (!(await rateAllowed(owner, "read"))) return json({ error: "Too many requests" }, 429);
    return json({ connections: await listConnections(owner) });
  } catch (error) { return failure(error); }
}

export async function DELETE(request: Request) {
  try {
    const owner = await ownerFor(request);
    if (!owner) return json({ error: "Unauthorized" }, 401);
    if (!(await rateAllowed(owner, "write"))) return json({ error: "Too many requests" }, 429);

    const db = getDatabase();
    const session = getMongoClient().startSession();
    try {
      await session.withTransaction(async () => {
        const subscriptions = db.collection<{ ownerId: string; provider: string; clientId?: string }>("event_subscriptions");
        const owned = await subscriptions.find({ ownerId: owner, provider: "dot" }, { session }).toArray();
        const clientIds = [...new Set([...owned.flatMap((item) => item.clientId ? [item.clientId] : []), ...(process.env.MCP_DOT_CLIENT_ID ? [process.env.MCP_DOT_CLIENT_ID] : [])])];
        const userIds = /^[a-f\d]{24}$/i.test(owner) ? [owner, new ObjectId(owner)] : [owner];
        if (clientIds.length) {
          const revokedThrough = Math.floor(Date.now() / 1000);
          for (const clientId of clientIds) {
            await db.collection<TokenRevocation>("mcp_token_revocations").updateOne(
              { _id: revocationId(owner, clientId) },
              { $max: { revokedThrough } },
              { session, upsert: true },
            );
          }
          const tokens = { userId: { $in: userIds }, clientId: { $in: clientIds } };
          await db.collection("oauthConsent").deleteMany(tokens, { session });
          await db.collection("oauthRefreshToken").deleteMany(tokens, { session });
          await db.collection("oauthAccessToken").deleteMany(tokens, { session });
        }
        await subscriptions.deleteMany({ ownerId: owner, provider: "dot" }, { session });
      });
    } finally { await session.endSession(); }
    return json({ success: true, ...(await finishDisconnect({ provider: "dot" })) });
  } catch (error) { return failure(error); }
}
