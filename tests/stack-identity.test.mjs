import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import test from "node:test";

const commonScript = resolve("scripts/stack-common.ps1");

function identity(root) {
  const output = execFileSync(
    "powershell.exe",
    [
      "-NoLogo",
      "-NoProfile",
      "-NonInteractive",
      "-ExecutionPolicy",
      "Bypass",
      "-Command",
      "$ErrorActionPreference = 'Stop'; . $env:STACK_TEST_COMMON; Get-StackIdentity -Root $env:STACK_TEST_ROOT | ConvertTo-Json -Compress",
    ],
    {
      encoding: "utf8",
      env: { ...process.env, STACK_TEST_COMMON: commonScript, STACK_TEST_ROOT: root },
    },
  );

  return JSON.parse(output.trim());
}

test("stack identity is stable for repeated invocations", () => {
  const root = "C:\\worktrees\\concur\\feature";
  assert.deepEqual(identity(root), identity(root));
});

test("equivalent Windows paths identify the same checkout", () => {
  assert.deepEqual(
    identity("C:\\Worktrees\\concur\\feature"),
    identity("c:\\worktrees\\concur\\feature\\"),
  );
});

test("worktrees with the same directory name do not share a project or ports", () => {
  const first = identity("C:\\worktrees\\alpha\\feature");
  const second = identity("C:\\worktrees\\beta\\feature");

  assert.notEqual(first.Project, second.Project);
  assert.notEqual(first.WebPort, second.WebPort);
  assert.notEqual(first.MongoPort, second.MongoPort);
  assert.notEqual(first.DesktopPort, second.DesktopPort);
});

test("project name and ports are usable by Compose and TCP", () => {
  const stack = identity("C:\\worktrees\\Concur App\\Feature #1");
  assert.match(stack.Project, /^[a-z0-9][a-z0-9_-]*$/);
  for (const [port, min, max] of [
    [stack.WebPort, 20000, 25999],
    [stack.MongoPort, 30000, 35999],
    [stack.DesktopPort, 40000, 45999],
  ]) {
    assert.ok(Number.isInteger(port), `port must be an integer: ${port}`);
    assert.ok(port >= min && port <= max, `port out of range: ${port}`);
  }
  assert.notEqual(stack.WebPort, stack.MongoPort);
  assert.notEqual(stack.WebPort, stack.DesktopPort);
});

test("tracked-process lookup rejects a reused or invalid process ID", () => {
  const command = [
    "$ErrorActionPreference = 'Stop'",
    ". $env:STACK_TEST_COMMON",
    "$ticks = (Get-Process -Id $PID).StartTime.ToUniversalTime().Ticks",
    "$match = Get-TrackedProcess -Record @{pid=$PID; startTicks=$ticks}",
    "$wrongStart = Get-TrackedProcess -Record @{pid=$PID; startTicks=($ticks - 10000000)}",
    "$missingPid = Get-TrackedProcess -Record @{pid=2147483647; startTicks=$ticks}",
    "@{ match = ($null -ne $match); wrongStart = ($null -ne $wrongStart); missingPid = ($null -ne $missingPid) } | ConvertTo-Json -Compress",
  ].join("; ");
  const output = execFileSync(
    "powershell.exe",
    ["-NoLogo", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", command],
    { encoding: "utf8", env: { ...process.env, STACK_TEST_COMMON: commonScript } },
  );
  assert.deepEqual(JSON.parse(output.trim()), {
    match: true,
    wrongStart: false,
    missingPid: false,
  });
});
