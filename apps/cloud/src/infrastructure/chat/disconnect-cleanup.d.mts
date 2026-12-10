export type RemoteCleanup = "unavailable" | "succeeded" | "failed";
export type DisconnectProvider = "dot" | "grok" | "openbot";
export type DeletionApi = { requiredScope: string; deleteRoutine: () => Promise<void> };
export function finishDisconnect(input: {
  provider: DisconnectProvider;
  grantedScopes?: readonly string[];
  deletion?: DeletionApi | null;
  timeoutMs?: number;
}): Promise<{ revoked: true; remoteCleanup: RemoteCleanup; instruction?: string }>;
