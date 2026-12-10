import { getDatabase, getMongoClient } from "@/infrastructure/database/mongodb";
import { failure, json, ownerFor, rateAllowed } from "@/infrastructure/chat/http";
import { createOpenBotSetup, openBotState } from "@/infrastructure/chat/openbot";
import { finishDisconnect } from "@/infrastructure/chat/disconnect-cleanup.mjs";
import { revokeOpenBotGrant } from "@/infrastructure/auth/openbot";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const owner = await ownerFor(request);
    if (!owner) return json({ error: "Unauthorized" }, 401);
    if (!await rateAllowed(owner, "read")) return json({ error: "Too many requests" }, 429);
    return json(await openBotState(owner));
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) {
  try {
    const owner = await ownerFor(request);
    if (!owner) return json({ error: "Unauthorized" }, 401);
    if (!await rateAllowed(owner, "write")) return json({ error: "Too many requests" }, 429);
    return json(await createOpenBotSetup(owner));
  } catch (error) { return failure(error); }
}

export async function DELETE(request: Request) {
  try {
    const owner = await ownerFor(request);
    if (!owner) return json({ error: "Unauthorized" }, 401);
    if (!await rateAllowed(owner, "write")) return json({ error: "Too many requests" }, 429);
    const db = getDatabase();
    const session = getMongoClient().startSession();
    try {
      await session.withTransaction(async () => {
        await db.collection<{ _id: string }>("openbot_connections").deleteOne({ _id: owner }, { session });
        await db.collection<{ _id: string }>("openbot_setups").deleteOne({ _id: owner }, { session });
        await revokeOpenBotGrant(owner, session);
      });
    } finally { await session.endSession(); }
    return json({ configured: false, ...(await finishDisconnect({ provider: "openbot" })) });
  } catch (error) { return failure(error); }
}
