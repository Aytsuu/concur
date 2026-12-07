export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  author: string;
  text: string;
  createdAt: string;
  replyToId?: string;
  deliveryStatus?: "none" | "pending" | "delivered" | "failed";
  grokDeliveryStatus?: "pending" | "delivered" | "failed" | "uncertain";
  openbotDeliveryStatus?: "pending" | "delivered" | "failed";

};

export type AssistantConnection = {
  id: "dot" | "grok" | "open" | "devin" | "claude" | "muse" | "minimax";
  name: string;
  status: "connected" | "authorized" | "disconnected" | "pending";
};
