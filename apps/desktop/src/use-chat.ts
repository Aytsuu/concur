import { invoke } from "@tauri-apps/api/core";
import { useCallback, useEffect, useRef, useState } from "react";
import { createTauriFetch } from "tauri-plugin-better-auth/client";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  author: string;
  text: string;
  createdAt: string;
  replyToId?: string;
  deliveryStatus?: "pending" | "delivered" | "failed" | "none";
  grokDeliveryStatus?: "pending" | "delivered" | "failed" | "uncertain";
  openbotDeliveryStatus?: "pending" | "delivered" | "failed";
};

export type Connection = {
  id: "dot" | "grok" | "open" | "devin" | "claude" | "muse" | "minimax";
  name: string;
  status: "connected" | "authorized" | "pending" | "disconnected";
};

const fetchCloud = createTauriFetch({ stream: false });

export function disconnectNotice(result: { remoteCleanup?: string; instruction?: string }) {
  if (result.remoteCleanup === "succeeded") return "Access is revoked. Removal from the assistant succeeded.";
  return result.instruction || "Access is revoked.";
}

export async function cloudRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const origin = await invoke<string>("get_cloud_origin");
  const response = await fetchCloud(`${origin}${path}`, init);
  if (!response.ok) throw new Error(`Cloud request failed (${response.status})`);
  return response.json() as Promise<T>;
}

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [connectionMessage, setConnectionMessage] = useState("");
  const [retryingMessage, setRetryingMessage] = useState<string | null>(null);
  const [error, setError] = useState("");
  const mounted = useRef(false);
  const pendingId = useRef<string | null>(null);
  const pendingText = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [chat, assistants] = await Promise.all([
        cloudRequest<{ messages: ChatMessage[] }>("/api/chat/messages"),
        cloudRequest<{ connections: Connection[] }>("/api/chat/connections"),
      ]);
      if (!mounted.current) return;
      setMessages(chat.messages);
      setConnections(assistants.connections);
      setError("");
    } catch {
      if (mounted.current) setError("Unable to load your conversation. Check your connection and try again.");
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 4000);
    return () => { mounted.current = false; window.clearInterval(timer); };
  }, [refresh]);

  async function send(text: string): Promise<boolean> {
    if (sending || !text.trim()) return false;
    const normalized = text.trim();
    if (pendingText.current !== normalized) {
      pendingId.current = crypto.randomUUID();
      pendingText.current = normalized;
    }
    setSending(true);
    try {
      const result = await cloudRequest<{ message: ChatMessage }>("/api/chat/messages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: normalized, clientMessageId: pendingId.current }),
      });
      if (mounted.current) {
        setMessages((existing) => existing.some((message) => message.id === result.message.id)
          ? existing : [...existing, result.message]);
        setError("");
        void refresh();
      }
      pendingId.current = null;
      pendingText.current = null;
      return true;
    } catch {
      if (mounted.current) setError("Your message could not be sent. Please try again.");
      return false;
    } finally {
      if (mounted.current) setSending(false);
    }
  }

  async function disconnectDot() {
    if (disconnecting) return;
    setDisconnecting(true);
    setConnectionMessage("");
    try {
      const result = await cloudRequest<{ success: boolean; remoteCleanup?: string; instruction?: string }>("/api/chat/connections", { method: "DELETE" });
      if (mounted.current) {
        setConnections((current) => current.map((connection) => connection.id === "dot" ? { ...connection, status: "disconnected" } : connection));
        setConnectionMessage(disconnectNotice(result));
        void refresh();
      }
    } catch {
      if (mounted.current) setConnectionMessage("Unable to disconnect Dot. Please try again.");
    } finally {
      if (mounted.current) setDisconnecting(false);
    }
  }

  async function retryGrok(messageId: string) {
    if (retryingMessage) return;
    setRetryingMessage(messageId);
    setError("");
    try {
      await cloudRequest<{ success: boolean }>("/api/chat/grok/retry", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messageId }),
      });
      await refresh();
    } catch {
      if (mounted.current) setError("Unable to retry delivery to Grok. Please try again.");
    } finally {
      if (mounted.current) setRetryingMessage(null);
    }
  }

  return { messages, connections, loading, sending, disconnecting, connectionMessage, error, send, refresh, disconnectDot, retryGrok, retryingMessage };
}
