import { clearTimeout, setTimeout } from "node:timers";

const instructions = {
  dot: "Access is revoked. In Dot, stop or remove the Concur monitoring task. Concur will no longer accept its requests.",
  grok: "Access is revoked. In Grok Bot, pause or delete the Concur messages routine. It can no longer reply.",
  openbot: "Access is revoked. In OpenBot, pause or remove the Concur routine. It can no longer reply.",
};

function withTimeout(promise, timeoutMs) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** Local revocation has already committed. Remote deletion never restores it. */
export async function finishDisconnect({ provider, grantedScopes = [], deletion = null, timeoutMs = 5000 }) {
  const instruction = instructions[provider];
  const authorized = Boolean(deletion && grantedScopes.includes(deletion.requiredScope));
  if (!authorized) return { revoked: true, remoteCleanup: "unavailable", instruction };
  try {
    await withTimeout(deletion.deleteRoutine(), timeoutMs);
    return { revoked: true, remoteCleanup: "succeeded" };
  } catch {
    return { revoked: true, remoteCleanup: "failed", instruction };
  }
}
