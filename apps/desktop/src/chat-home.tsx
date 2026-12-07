import { Button, Textarea } from "@concur/ui";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { GrokSetup } from "./grok-setup";
import { OpenBotSetup } from "./openbot-setup";
import { useChat, type ChatMessage } from "./use-chat";

type ChatHomeProps = { onLogOut: () => void; signingOut: boolean; error?: string };

function ChatIcon({ className = "" }: { className?: string }) {
  return <svg aria-hidden="true" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5 7.7 7.7 0 0 1-3.4-.8L5 19.5l1.2-4A7.5 7.5 0 1 1 20 11.5Z" /></svg>;
}

function deliveryLabel(message: ChatMessage) {
  switch (message.deliveryStatus) {
    case "pending": return "Sending to assistants";
    case "delivered": return "Accepted by assistant service";
    case "failed": return "Delivery failed";
    case "none": return "No assistants listening";
    default: return "";
  }
}

function openBotDeliveryLabel(message: ChatMessage) {
  switch (message.openbotDeliveryStatus) {
    case "pending": return "Sending to OpenBot";
    case "delivered": return "OpenBot accepted the event; check for a reply.";
    case "failed": return "OpenBot could not receive this message. Check that its host and routine are available.";
    default: return "";
  }
}

export function ChatHome({ onLogOut, signingOut, error: authError }: ChatHomeProps) {
  const { messages, connections, loading, sending, disconnecting, connectionMessage, error, send, refresh, disconnectDot, retryGrok, retryingMessage } = useChat();
  const [draft, setDraft] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const lastMessage = messages.at(-1)?.id;

  useEffect(() => { bottom.current?.scrollIntoView({ block: "end" }); }, [lastMessage]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    if (await send(text)) setDraft((current) => current.trim() === text ? "" : current);
  }

  function onComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <div className="flex h-screen min-h-0 bg-background text-foreground">
      <aside aria-label="Workspace navigation" className="flex w-60 shrink-0 flex-col border-r border-border bg-card px-3 py-4 max-sm:w-36 max-sm:px-2">
        <div className="flex h-10 items-center gap-3 px-2">
          <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-lg bg-foreground text-sm font-semibold text-background">C</span>
          <span className="text-sm font-semibold tracking-tight max-sm:hidden">Concur</span>
        </div>
        <div className="mt-8 flex items-center gap-3 rounded-lg bg-muted px-3 py-2 text-sm font-medium max-sm:justify-center max-sm:px-0" aria-current="page">
          <ChatIcon className="size-4 shrink-0" /><span className="max-sm:hidden">Conversation</span>
        </div>
        <section className="mt-9" aria-labelledby="assistants-heading">
          <h2 id="assistants-heading" className="px-3 text-xs font-medium text-muted-foreground">Assistants</h2>
          <ul className="mt-2 space-y-1">
            {connections.length === 0 && <li className="px-3 py-2 text-xs text-muted-foreground">No assistants connected yet</li>}
            {connections.map((connection) => (
              <li key={connection.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                <span>{connection.name}</span>
                <span className="text-xs text-muted-foreground">{connection.status === "connected" ? (connection.id === "open" ? "Configured" : connection.id === "grok" ? "Ready" : "Listening") : connection.status === "authorized" ? (connection.id === "grok" || connection.id === "open" ? "Setup needed" : "Approved") : connection.status === "pending" ? "Pending" : "Not connected"}</span>
                {connection.id === "dot" && connection.status === "authorized" && <p className="w-full text-xs text-muted-foreground">Ask Dot to monitor new Concur messages and reply in Concur.</p>}
                {connection.id === "dot" && (connection.status === "connected" || connection.status === "authorized") && <Button variant="outline" size="sm" onClick={() => void disconnectDot()} disabled={disconnecting} aria-label="Disconnect Dot">{disconnecting ? "Disconnecting..." : "Disconnect"}</Button>}
                {connection.id === "grok" && <GrokSetup onChanged={() => void refresh()} connected={connection.status === "connected"} />}
                {connection.id === "open" && <OpenBotSetup onChanged={() => void refresh()} status={connection.status} />}
              </li>
            ))}
          </ul>
          {connectionMessage && <p role="status" className="px-3 py-2 text-xs text-muted-foreground">{connectionMessage}</p>}
        </section>
        <div className="mt-auto border-t border-border pt-3">
          <Button className="w-full justify-start max-sm:justify-center max-sm:px-0" variant="ghost" onClick={onLogOut} disabled={signingOut} aria-label={signingOut ? "Signing out" : "Log out"}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M10 17l5-5-5-5M15 12H3M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /></svg>
            <span className="max-sm:hidden">{signingOut ? "Signing out..." : "Log out"}</span>
          </Button>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center border-b border-border px-6"><h1 className="text-sm font-semibold">Conversation</h1></header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6" aria-label="Conversation messages">
          <div className="mx-auto flex min-h-full max-w-3xl flex-col py-8">
            {loading && <p className="my-auto text-center text-sm text-muted-foreground" role="status">Loading conversation...</p>}
            {!loading && messages.length === 0 && <div className="my-auto text-center"><div className="mx-auto flex size-11 items-center justify-center rounded-xl border border-border bg-card"><ChatIcon className="size-5 text-muted-foreground" /></div><h2 className="mt-5 text-xl font-semibold tracking-tight">Start a conversation</h2><p className="mt-2 text-sm text-muted-foreground">Send a message to your connected assistants.</p></div>}
            <ol className="space-y-7" aria-label="Messages">
              {messages.map((message) => <li key={message.id} className="flex gap-3"><span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-xs font-semibold">{message.role === "user" ? "Y" : message.author.slice(0, 1).toUpperCase()}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-baseline gap-x-2 gap-y-1"><span className="text-sm font-semibold">{message.role === "user" ? "You" : message.author}</span><time dateTime={message.createdAt} className="text-xs text-muted-foreground">{new Date(message.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time>{deliveryLabel(message) && <span className="text-xs text-muted-foreground">{deliveryLabel(message)}</span>}</div><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{message.text}</p>{openBotDeliveryLabel(message) && <p className="mt-3 text-xs text-muted-foreground">{openBotDeliveryLabel(message)}</p>}{(message.grokDeliveryStatus === "uncertain" || message.grokDeliveryStatus === "failed") && <div className="mt-3 space-y-2"><p className="text-xs text-muted-foreground">{message.grokDeliveryStatus === "uncertain" ? "Grok may have received this message. Retrying may start another run." : "Grok did not accept this message."}</p><Button variant="outline" size="sm" onClick={() => void retryGrok(message.id)} disabled={!!retryingMessage}>{retryingMessage === message.id ? "Retrying..." : "Retry Grok delivery"}</Button></div>}</div></li>)}
            </ol>
            <div ref={bottom} />
          </div>
        </div>
        <div className="shrink-0 px-6 pb-6 pt-3">
          <div className="mx-auto max-w-3xl">
            {(error || authError) && <div role="alert" className="mb-3 flex items-center justify-between gap-4 text-sm text-destructive"><span>{error || authError}</span>{error && <Button variant="ghost" size="sm" onClick={() => void refresh()}>Retry</Button>}</div>}
            <form onSubmit={(event) => void submit(event)} className="rounded-xl border border-border bg-card p-2">
              <label htmlFor="message" className="sr-only">Message your assistants</label>
              <Textarea id="message" className="min-h-16 resize-none border-0 px-3 py-2" placeholder="Message your assistants..." value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={onComposerKeyDown} maxLength={10000} />
              <div className="flex items-center justify-between px-2 pb-1"><span className="text-xs text-muted-foreground">Enter to send · Shift + Enter for a new line</span><Button type="submit" size="sm" disabled={!draft.trim() || sending}>{sending ? "Sending..." : "Send"}</Button></div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
