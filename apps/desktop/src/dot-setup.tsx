import { invoke } from "@tauri-apps/api/core";
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Input } from "@concur/ui";
import { useEffect, useState } from "react";
import type { Connection } from "./use-chat";

type DotSetupProps = {
  status: Connection["status"];
  disconnecting: boolean;
  connectionMessage: string;
  onDisconnect: () => void;
};

const monitorInstruction = "Use the Concur app to listen for new messages and reply to each message in Concur. Keep monitoring until I ask you to stop.";

export function DotSetup({ status, disconnecting, connectionMessage, onDisconnect }: DotSetupProps) {
  const [open, setOpen] = useState(false);
  const [mcpUrl, setMcpUrl] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    let active = true;
    void invoke<string>("get_cloud_origin").then((origin) => {
      if (active) setMcpUrl(`${origin}/mcp`);
    }).catch(() => { if (active) setError("Unable to load the Concur server address. Please try again."); });
    return () => { active = false; };
  }, [open]);

  function changeOpen(value: boolean) {
    setOpen(value);
    if (!value) { setMessage(""); setError(""); }
  }

  async function copy(value: string) {
    setError("");
    try { await navigator.clipboard.writeText(value); setMessage("Copied."); }
    catch { setError("Unable to copy automatically. Select the text and copy it instead."); }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>{status === "connected" || status === "authorized" ? "Manage" : "Set up"}</DialogTrigger>
      <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Connect Dot</DialogTitle>
          <DialogDescription>Connect Concur to ChatGPT, then ask Dot to monitor your conversation.</DialogDescription>
        </DialogHeader>
        <div className="space-y-5 text-sm">
          <section className="space-y-2">
            <h3 className="font-medium">1. Connect Concur in ChatGPT</h3>
            <p className="text-muted-foreground">In ChatGPT, connect the Concur app and approve access using your Concur account. If you are setting up the custom app, use this server address.</p>
            <div className="flex gap-2"><Input aria-label="Concur Dot MCP server URL" value={mcpUrl} readOnly /><Button variant="outline" size="sm" disabled={!mcpUrl} onClick={() => void copy(mcpUrl)} aria-label="Copy Concur Dot server address">Copy</Button></div>
            {mcpUrl && !mcpUrl.startsWith("https://") && <p className="text-muted-foreground">ChatGPT needs a public HTTPS address to reach Concur.</p>}
            <p role="status" className="text-muted-foreground">{status === "connected" ? "Concur is approved and a monitoring subscription is registered." : status === "authorized" ? "Concur is approved. Ask Dot to monitor messages to finish setup." : "Connect and approve Concur in ChatGPT to continue."}</p>
          </section>
          <section className="space-y-2">
            <h3 className="font-medium">2. Ask Dot to monitor messages</h3>
            <p className="text-muted-foreground">In a ChatGPT conversation with the Concur app enabled, send Dot this instruction:</p>
            <p className="rounded-lg border border-border bg-muted p-3 text-muted-foreground">{monitorInstruction}</p>
            <Button variant="outline" size="sm" onClick={() => void copy(monitorInstruction)}>Copy instruction</Button>
            <p className="text-muted-foreground">Monitoring depends on ChatGPT keeping the task active. If Dot stops listening, check the task in ChatGPT and ask it to monitor again.</p>
          </section>
          {message && <p role="status" className="text-muted-foreground">{message}</p>}
          {connectionMessage && <p role="status" className="text-muted-foreground">{connectionMessage}</p>}
          {error && <p role="alert" className="text-destructive">{error}</p>}
        </div>
        <DialogFooter>{(status === "connected" || status === "authorized") && <Button variant="destructive" onClick={onDisconnect} disabled={disconnecting}>{disconnecting ? "Disconnecting..." : "Disconnect Dot"}</Button>}</DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
