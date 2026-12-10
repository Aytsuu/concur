import assert from "node:assert/strict";
import test from "node:test";
import { finishDisconnect } from "../apps/cloud/src/infrastructure/chat/disconnect-cleanup.mjs";

test("current assistants have no authorized deletion API", async () => {
  for (const provider of ["dot", "grok", "openbot"]) {
    let called = false;
    const result = await finishDisconnect({
      provider,
      grantedScopes: ["mcp:tools"],
      deletion: { requiredScope: "routine:delete", deleteRoutine: async () => { called = true; } },
    });
    assert.equal(result.revoked, true);
    assert.equal(result.remoteCleanup, "unavailable");
    assert.match(result.instruction, /Access is revoked/);
    assert.equal(called, false, "A missing deletion scope must not call the provider");
  }
  const untouched = await finishDisconnect({ provider: "grok" });
  assert.equal(untouched.remoteCleanup, "unavailable");
  assert.match(untouched.instruction, /Grok Bot/);
});

test("remote cleanup reports success or failure without restoring access", async () => {
  const grantedScopes = ["routine:delete"];
  const succeeded = await finishDisconnect({
    provider: "openbot",
    grantedScopes,
    deletion: { requiredScope: "routine:delete", deleteRoutine: async () => {} },
  });
  assert.deepEqual(succeeded, { revoked: true, remoteCleanup: "succeeded" });

  let revoked = true;
  const failed = await finishDisconnect({
    provider: "grok",
    grantedScopes,
    deletion: { requiredScope: "routine:delete", deleteRoutine: async () => { throw new Error("unreachable"); } },
  });
  assert.equal(revoked, true);
  assert.equal(failed.revoked, true);
  assert.equal(failed.remoteCleanup, "failed");
  assert.match(failed.instruction, /pause or delete/);

  const timedOut = await finishDisconnect({
    provider: "dot",
    grantedScopes,
    timeoutMs: 20,
    deletion: { requiredScope: "routine:delete", deleteRoutine: () => new Promise(() => {}) },
  });
  assert.equal(timedOut.revoked, true);
  assert.equal(timedOut.remoteCleanup, "failed");
  assert.match(timedOut.instruction, /Dot/);
});
