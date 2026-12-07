import { getDatabase } from "@/infrastructure/database/mongodb";
import { failure, json, ownerFor, rateAllowed } from "@/infrastructure/chat/http";
import { grokAuthorized } from "@/infrastructure/delivery/grok-authorization.mjs";
import { sendGrokWebhook } from "@/infrastructure/delivery/grok-webhook.mjs";
import { decryptSecret } from "@/infrastructure/delivery/webhook.mjs";

export const runtime = "nodejs";

type Connection = { _id: string; generation: string; encryptedUrl: string; encryptedKey: string };

export async function POST(request: Request) {
  try {
    const owner = await ownerFor(request);
    if (!owner) return json({ error: "Unauthorized" }, 401);
    if (!await rateAllowed(owner, "write")) return json({ error: "Too many requests" }, 429);
    const db = getDatabase();
    const connection = await db.collection<Connection>("grok_connections").findOne({ _id: owner });
    if (!connection || !await grokAuthorized(db, owner, connection.generation)) return json({ error: "Complete Grok setup before testing" }, 409);
    // This explicit user action may start a Grok run. No message is delivered.
    try {
      const response = await sendGrokWebhook({ url: decryptSecret(connection.encryptedUrl), key: decryptSecret(connection.encryptedKey) }, JSON.stringify({ type: "connection_test" }));
      return json({ accepted: response.status === 200 });
    } catch {
      return json({ error: "Unable to confirm test delivery" }, 502);
    }
  } catch (error) { return failure(error); }
}
