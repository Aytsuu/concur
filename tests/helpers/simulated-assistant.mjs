import { createHash } from "node:crypto";
import { processOne } from "../../apps/cloud/src/infrastructure/delivery/delivery.mjs";

// A stable UUID lets an assistant retry a delivery without duplicating its reply.
function replyKey(eventId) {
  const bytes = createHash("sha256").update(eventId).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

async function callTool(rpc, name, args) {
  const response = await rpc("tools/call", { name, arguments: args });
  if (!response.ok) throw new Error(`Assistant tool ${name} failed (${response.status})`);
  const body = await response.json();
  if (body.error || body.result?.isError || !body.result) throw new Error(`Assistant tool ${name} failed`);
  return body.result;
}

/**
 * Test-only assistant. The caller supplies an OAuth-authenticated MCP client
 * and an isolated database. Only this test transport is injected; production
 * webhook DNS, TLS, authentication and callback validation remain unchanged.
 */
export function createSimulatedAssistant({ db, rpc, subscriptionId, secret }) {
  return {
    async deliverOne(now = new Date()) {
      return processOne(db, {
        now,
        send: async (subscription, eventId, body) => {
          if (subscription.id !== subscriptionId || subscription.secret !== secret) throw new Error("Unexpected assistant subscription");
          const event = JSON.parse(body);
          if (event.name !== "message.created" || event.eventId !== eventId || typeof event.data?.messageId !== "string" || typeof event.data?.text !== "string") {
            throw new Error("Unexpected assistant event");
          }
          await callTool(rpc, "get_message", { messageId: event.data.messageId });
          await callTool(rpc, "send_reply", {
            messageId: event.data.messageId,
            text: `Simulated assistant: ${event.data.text}`,
            idempotencyKey: replyKey(eventId),
          });
          return { status: 200, body: "" };
        },
      });
    },
  };
}
