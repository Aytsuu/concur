import { invoke } from "@tauri-apps/api/core";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Input, Label } from "@concur/ui";
import { useEffect, useState, type FormEvent } from "react";
import { cloudRequest, disconnectNotice } from "./use-chat";

type GrokSetupProps = { onChanged: () => void; connected: boolean };

const routineInstruction = "Create an active webhook routine named Concur messages. Do not use a Concur connection. Its instruction is: a webhook POST sends JSON with messageId, text, and idempotencyKey. Read those three fields and take no other action. After the routine is saved, tell me to open it on the desktop and copy the webhook POST URL and the key.";
const replyInstruction = "Update the Concur messages webhook routine. Keep its webhook URL and key. Change its instruction to: for each webhook, call the Concur tool send_reply. Pass messageId and idempotencyKey from the JSON unchanged, and put the reply in text. Keep the routine active.";

export function GrokSetup({ onChanged, connected }: GrokSetupProps) {
  const [open, setOpen] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [clientConfigured, setClientConfigured] = useState(false);
  const [replyAuthorized, setReplyAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [url, setUrl] = useState("");
  const [key, setKey] = useState("");
  const [mcpUrl, setMcpUrl] = useState("");
  const [oauthClient, setOauthClient] = useState<{ clientId: string; clientSecret: string; serverUrl: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    let active = true;
    setError("");
    setMessage("");
    setLoading(true);
    const refreshAuthorization = async () => {
      const connection = await cloudRequest<{ configured: boolean; clientConfigured: boolean; replyAuthorized: boolean }>("/api/chat/grok");
      if (active) {
        setConfigured(connection.configured);
        setClientConfigured(connection.clientConfigured);
        setReplyAuthorized(connection.replyAuthorized);
        setLoading(false);
        if (connection.replyAuthorized) setOauthClient(null);
      }
    };
    void Promise.all([refreshAuthorization(), invoke<string>("get_cloud_origin")])
      .then(([, origin]) => {
        if (!active) return;
        setMcpUrl(`${origin}/mcp/grok`);
      })
      .catch(() => { if (active) { setLoading(false); setError("Unable to load Grok setup. Please try again."); } });
    const timer = window.setInterval(() => { void refreshAuthorization().catch(() => { if (active) setError("Unable to check Grok's connection. Please try again."); }); }, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, [open]);

  function changeOpen(value: boolean) {
    setOpen(value);
    if (!value) { setKey(""); setUrl(""); setOauthClient(null); setMessage(""); setError(""); }
  }

  async function createOauthClient(replace = false) {
    setBusy(true);
    setError("");
    setMessage("");
    setOauthClient(null);
    try {
      const credentials = await cloudRequest<{ clientId: string; clientSecret: string; serverUrl: string }>("/api/chat/grok/oauth-client", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ replace }),
      });
      setMcpUrl(credentials.serverUrl);
      setOauthClient(credentials);
      setClientConfigured(true);
    } catch { setError("Unable to create the connection credentials. Please try again."); }
    finally { setBusy(false); }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const connection = await cloudRequest<{ configured: boolean; clientConfigured: boolean; replyAuthorized: boolean }>("/api/chat/grok", {
        method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: url.trim(), key: key.trim() }),
      });
      setConfigured(connection.configured);
      setClientConfigured(connection.clientConfigured);
      setReplyAuthorized(connection.replyAuthorized);
      setUrl("");
      setKey("");
      setOauthClient(null);
      setMessage(connection.replyAuthorized ? "Grok routine updated. Your connector remains authorized." : "Grok routine saved. Complete the Concur connection in Grok to allow replies.");
      onChanged();
    } catch {
      setError("Unable to save the routine. Check the URL and key, then try again.");
    } finally { setBusy(false); }
  }

  async function test() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await cloudRequest<{ accepted: boolean }>("/api/chat/grok/test", { method: "POST" });
      setMessage(result.accepted ? "Grok accepted the test. Check Grok for the run; acceptance does not confirm a reply." : "Grok did not accept the test. Check the routine and try again.");
    } catch { setError("Unable to confirm the test. Check Grok's routine and try again."); }
    finally { setBusy(false); }
  }

  async function disconnect() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await cloudRequest<{ configured: boolean; remoteCleanup?: string; instruction?: string }>("/api/chat/grok", { method: "DELETE" });
      setConfigured(false);
      setClientConfigured(false);
      setReplyAuthorized(false);
      setUrl("");
      setKey("");
      setOauthClient(null);
      setMessage(disconnectNotice(result));
      onChanged();
    } catch { setError("Unable to disconnect Grok. Please try again."); }
    finally { setBusy(false); }
  }

  async function copy(value: string) {
    try { await navigator.clipboard.writeText(value); setMessage("Copied."); }
    catch { setError("Unable to copy automatically. Select the text and copy it instead."); }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>{configured || connected ? "Manage" : "Set up"}</DialogTrigger>
      <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Connect Grok Bot</DialogTitle>
          <DialogDescription>Connect a Grok routine to receive messages and allow Grok to reply in Concur.</DialogDescription>
        </DialogHeader>
        <div className="space-y-5 text-sm">
          {loading && <p role="status" className="text-muted-foreground">Loading connection…</p>}
          {!loading && !configured && <section className="space-y-2">
            <h3 className="font-medium">1. Create a webhook routine</h3>
            <p className="text-muted-foreground">Ask Grok Bot for a webhook with this instruction. Concur does not need to be connected. Then open the routine on the desktop and copy its POST URL and key into step 2.</p>
            <p className="rounded-lg border border-border bg-muted p-3 text-muted-foreground">{routineInstruction}</p>
            <Button variant="outline" size="sm" onClick={() => void copy(routineInstruction)}>Copy instruction</Button>
          </section>}
          {!loading && configured && <section className="space-y-2"><h3 className="font-medium">Routine saved</h3><p className="text-muted-foreground">Your existing Grok routine is saved. You do not need to create it again to reconnect.</p></section>}
          {!loading && <details open={!configured || undefined} className="space-y-3">
            {configured && <summary className="cursor-pointer font-medium">Change routine settings</summary>}
          <form className="space-y-3" onSubmit={(event) => void save(event)}>
            <h3 className="font-medium">{configured ? "Update the routine" : "2. Save the routine in Concur"}</h3>
            <div className="space-y-2"><Label htmlFor="grok-webhook-url">Routine URL</Label><Input id="grok-webhook-url" type="url" required value={url} onChange={(event) => setUrl(event.target.value)} autoComplete="off" placeholder="https://..." /></div>
            <div className="space-y-2"><Label htmlFor="grok-webhook-key">Routine key</Label><Input id="grok-webhook-key" type="password" required value={key} onChange={(event) => setKey(event.target.value)} autoComplete="off" /></div>
            <p className="text-xs text-muted-foreground">Paste the key itself. Your saved key is not shown again.</p>
            <Button type="submit" disabled={busy || !url.trim() || !key.trim()}>{busy ? "Working..." : configured ? "Update routine" : "Save routine"}</Button>
          </form></details>}
          {!loading && <section className="space-y-2">
            <h3 className="font-medium">{configured ? "Concur connector" : "3. Connect Concur in Grok Bot"}</h3>
            <p className="text-muted-foreground">{clientConfigured ? "If authorization is required, open your existing Concur connector in Grok Bot and sign in again. Your saved routine and connector credentials stay the same." : "Add this MCP server as a custom connector in Grok Bot. Create credentials, enter them in the connector settings, then sign in to Concur with Google and approve access."}</p>
            <div className="flex gap-2"><Input aria-label="Concur MCP server URL" value={mcpUrl} readOnly /><Button variant="outline" size="sm" disabled={!mcpUrl} onClick={() => void copy(mcpUrl)}>Copy</Button></div>
            {mcpUrl && !mcpUrl.startsWith("https://") && <p className="text-muted-foreground">A public HTTPS cloud address is needed for Grok Bot to reach Concur.</p>}
            {replyAuthorized ? <p role="status" className="text-muted-foreground">Grok is authorized to reply in Concur.</p> : clientConfigured ? <p role="status" className="text-muted-foreground">Authorization is required. Sign in again from your existing Grok connector.</p> : <Button variant="outline" size="sm" disabled={!configured || busy} onClick={() => void createOauthClient()}>Create credentials</Button>}
            {clientConfigured && !oauthClient && <details className="space-y-2"><summary className="cursor-pointer">Replace connector credentials</summary><p className="text-muted-foreground">Use this only if Grok no longer has the existing credentials. Replacing them revokes the existing connector and requires updating Grok&apos;s connector settings. Your saved routine is retained.</p><Button variant="outline" size="sm" disabled={!configured || busy} onClick={() => void createOauthClient(true)}>Replace credentials</Button></details>}
            {replyAuthorized && <details className="space-y-2"><summary className="cursor-pointer">Configure routine replies</summary><p className="text-muted-foreground">If the routine has not been configured to reply yet, ask Grok to update it. The webhook URL and key stay the same.</p><p className="rounded-lg border border-border bg-muted p-3 text-muted-foreground">{replyInstruction}</p><Button variant="outline" size="sm" onClick={() => void copy(replyInstruction)}>Copy reply instruction</Button></details>}
            {oauthClient && !replyAuthorized && <div className="space-y-3">
              <p className="text-xs text-muted-foreground">Copy these into Grok now. The client secret is shown only here; replacing the credentials revokes the previous connection.</p>
              <div className="space-y-2"><Label htmlFor="grok-client-id">Client ID</Label><div className="flex gap-2"><Input id="grok-client-id" value={oauthClient.clientId} readOnly /><Button variant="outline" size="sm" onClick={() => void copy(oauthClient.clientId)}>Copy</Button></div></div>
              <div className="space-y-2"><Label htmlFor="grok-client-secret">Client secret</Label><div className="flex gap-2"><Input id="grok-client-secret" type="password" value={oauthClient.clientSecret} readOnly autoComplete="off" /><Button variant="outline" size="sm" onClick={() => void copy(oauthClient.clientSecret)}>Copy</Button></div></div>
            </div>}
          </section>}
          {configured && <section className="space-y-2"><h3 className="font-medium">Test the routine</h3><p className="text-muted-foreground">This sends a test to Grok and may start a Bot run.{!replyAuthorized && " Connect Concur in Grok first to enable testing."}</p><Button variant="outline" size="sm" onClick={() => void test()} disabled={busy || !replyAuthorized}>Send test</Button></section>}
          {message && <p role="status" className="text-muted-foreground">{message}</p>}
          {error && <p role="alert" className="text-destructive">{error}</p>}
        </div>
        <DialogFooter>
          {(configured || connected) && <Button variant="destructive" onClick={() => void disconnect()} disabled={busy}>Disconnect Grok</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
