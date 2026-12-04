import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, copyFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

function invokeStop(argument) {
  const root = mkdtempSync(join(tmpdir(), "concur-stop-"));
  try {
    mkdirSync(join(root, "scripts"));
    for (const name of ["stop.ps1", "stack-common.ps1"]) {
      copyFileSync(resolve("scripts", name), join(root, "scripts", name));
    }
    const command = [
      "$global:calls = [System.Collections.Generic.List[string]]::new()",
      "function global:docker { $global:calls.Add(($args -join ' ')); $global:LASTEXITCODE = 0 }",
      argument ? "& $env:TEST_STOP -Docker" : "& $env:TEST_STOP",
      "if (-not $?) { exit 1 }",
      "$global:calls | ConvertTo-Json -Compress",
    ].join("; ");
    return execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", command], {
      encoding: "utf8",
      env: { ...process.env, TEST_STOP: join(root, "scripts", "stop.ps1") },
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("normal stop does not stop Docker Desktop", () => {
  const output = invokeStop(false);
  assert.match(output, /compose .* stop mongodb/);
  assert.doesNotMatch(output, /desktop stop/);
});

test("explicit Docker stop also requests Docker Desktop shutdown", () => {
  const output = invokeStop(true);
  assert.match(output, /compose .* stop mongodb/);
  assert.match(output, /desktop stop --timeout 180/);
});

function invokeStopWithProcesses(staleDesktop) {
  const root = mkdtempSync(join(tmpdir(), "concur-stop-processes-"));
  try {
    mkdirSync(join(root, "scripts"));
    mkdirSync(join(root, ".stack"));
    for (const name of ["stop.ps1", "stack-common.ps1"]) {
      copyFileSync(resolve("scripts", name), join(root, "scripts", name));
    }
    const command = [
      "$ErrorActionPreference = 'Stop'",
      ". $env:TEST_COMMON",
      "$global:calls = [System.Collections.Generic.List[string]]::new()",
      "function global:docker { $global:calls.Add(('docker ' + ($args -join ' '))); $global:LASTEXITCODE = 0 }",
      "function global:taskkill.exe { $global:calls.Add(('taskkill ' + ($args -join ' '))); $global:LASTEXITCODE = 0 }",
      "$web = Get-Process -Id $PID",
      "$desktop = Get-Process -Id ([int]$env:TEST_PARENT_PID)",
      "$desktopTicks = $desktop.StartTime.ToUniversalTime().Ticks",
      "if ($env:TEST_STALE -eq '1') { $desktopTicks = $desktopTicks - 10000000 }",
      "$identity = Get-StackIdentity -Root $env:TEST_ROOT",
      "$state = @{ project=$identity.Project; mongoPort=$identity.MongoPort; web=@{pid=$web.Id;startTicks=$web.StartTime.ToUniversalTime().Ticks}; desktop=@{pid=$desktop.Id;startTicks=$desktopTicks} }",
      "$state | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $env:TEST_STATE -Encoding UTF8",
      "& $env:TEST_STOP",
      "if (-not $?) { exit 1 }",
      "$result = @{ calls=@($global:calls); state=(Get-Content -Raw -LiteralPath $env:TEST_STATE | ConvertFrom-Json); webPid=$web.Id; desktopPid=$desktop.Id } | ConvertTo-Json -Depth 6 -Compress",
      "Write-Output ('TESTRESULT:' + $result)",
    ].join("; ");
    const output = execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", command], {
      encoding: "utf8",
      env: {
        ...process.env,
        TEST_ROOT: root,
        TEST_COMMON: join(root, "scripts", "stack-common.ps1"),
        TEST_STOP: join(root, "scripts", "stop.ps1"),
        TEST_STATE: join(root, ".stack", "stack.json"),
        TEST_PARENT_PID: String(process.pid),
        TEST_STALE: staleDesktop ? "1" : "0",
      },
    });
    const result = output.match(/TESTRESULT:(\{[^\r\n]+\})/);
    assert.ok(result, `Missing test result: ${output}`);
    return JSON.parse(result[1]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("stop terminates both tracked process trees and clears their records", () => {
  const result = invokeStopWithProcesses(false);
  assert.ok(result.calls.includes(`taskkill /PID ${result.webPid} /T /F`));
  assert.ok(result.calls.includes(`taskkill /PID ${result.desktopPid} /T /F`));
  assert.equal(result.state.web, null);
  assert.equal(result.state.desktop, null);
});

test("stop never terminates a desktop PID whose start time does not match", () => {
  const result = invokeStopWithProcesses(true);
  assert.ok(result.calls.includes(`taskkill /PID ${result.webPid} /T /F`));
  assert.ok(!result.calls.some((call) => call === `taskkill /PID ${result.desktopPid} /T /F`));
  assert.equal(result.state.web, null);
  assert.equal(result.state.desktop, null);
});
