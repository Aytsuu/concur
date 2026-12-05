import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";

function startMockStack({ website = "http://localhost:3000", legacyWeb = false } = {}) {
  const root = mkdtempSync(join(tmpdir(), "concur-stack-start-"));
  try {
    mkdirSync(join(root, "scripts"));
    copyFileSync(resolve("scripts/dev.ps1"), join(root, "scripts/dev.ps1"));
    const common = readFileSync(resolve("scripts/stack-common.ps1"), "utf8");
    writeFileSync(join(root, "scripts/stack-common.ps1"), `${common}\n${String.raw`
function Test-LocalPortListening { param([int]$Port) return $global:desktopStarted }
function Get-TrackedProcess { param($Record) if ($Record) { return [pscustomobject]@{ Id = $Record.pid } } }
`}`);
    for (const file of ["apps/cloud/node_modules/next/dist/bin/next", "apps/desktop/node_modules/@tauri-apps/cli/tauri.js"]) {
      const path = join(root, file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, "");
    }

    const command = String.raw`
$ErrorActionPreference = 'Stop'
$global:starts = [System.Collections.Generic.List[object]]::new()
$global:desktopStarted = $false
function global:cargo.exe { }
function global:docker { $global:LASTEXITCODE = 0 }
function global:Invoke-WebRequest { [CmdletBinding()] param([string]$Uri, [switch]$UseBasicParsing, [int]$TimeoutSec) return [pscustomobject]@{ StatusCode = 200 } }
function global:Get-Process { [CmdletBinding()] param([string]$Name) return [pscustomobject]@{ StartTime = [DateTime]::UtcNow } }
function global:Start-Process {
  [CmdletBinding()]
  param($FilePath, $ArgumentList, $WorkingDirectory, $WindowStyle, [switch]$PassThru, $RedirectStandardOutput, $RedirectStandardError)
  $global:starts.Add([pscustomobject]@{ workingDirectory = $WorkingDirectory; website = $env:VITE_CONCUR_WEBSITE_URL; cloud = $env:VITE_CONCUR_CLOUD_URL; nativeCloud = $env:CONCUR_CLOUD_URL; api = $env:VITE_CONCUR_API_URL; serverWebsite = $env:WEBSITE_URL })
  if ($WorkingDirectory -like '*desktop') {
    $global:desktopStarted = $true
    Set-Content -LiteralPath $RedirectStandardError -Value 'Running target\debug\concur-desktop.exe'
  }
  return [pscustomobject]@{ Id = 1000 + $global:starts.Count; StartTime = [DateTime]::UtcNow }
}
if ($env:TEST_LEGACY_WEB -eq '1') {
  . $env:TEST_COMMON
  $identity = Get-StackIdentity -Root $env:TEST_ROOT
  New-Item -ItemType Directory -Force -Path (Split-Path -Parent $env:TEST_STATE) | Out-Null
  @{ project = $identity.Project; cloudPort = $identity.CloudPort; webPort = 23241; web = @{ pid = 4444; startTicks = 12345 } } | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $env:TEST_STATE -Encoding UTF8
}
& $env:TEST_DEV
if (-not $?) { exit 1 }
$result = @{ starts = @($global:starts); state = (Get-Content -Raw -LiteralPath $env:TEST_STATE | ConvertFrom-Json) } | ConvertTo-Json -Depth 7 -Compress
Write-Output ('TESTRESULT:' + $result)
`;
    const output = execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", command], {
      encoding: "utf8",
      env: {
        ...process.env,
        TEST_DEV: join(root, "scripts/dev.ps1"),
        TEST_COMMON: join(root, "scripts/stack-common.ps1"),
        TEST_ROOT: root,
        TEST_STATE: join(root, ".stack/stack.json"),
        TEST_LEGACY_WEB: legacyWeb ? "1" : "0",
        WEBSITE_URL: website,
        VITE_CONCUR_WEBSITE_URL: website,
      },
      timeout: 15000,
    });
    const match = output.match(/TESTRESULT:(\{[^\r\n]+\})/);
    assert.ok(match, `Missing test result: ${output}`);
    const result = JSON.parse(match[1]);
    assert.equal(result.starts.length, 2);
    assert.match(result.starts[0].workingDirectory, /apps[\\/]cloud$/);
    assert.match(result.starts[1].workingDirectory, /apps[\\/]desktop$/);
    assert.equal(result.starts[0].serverWebsite, website);
    assert.equal(result.starts[1].website, website);
    assert.equal(result.starts[1].cloud, `http://localhost:${result.state.cloudPort}`);
    assert.equal(result.starts[1].nativeCloud, `http://localhost:${result.state.cloudPort}`);
    assert.equal(result.starts[1].api, `http://localhost:${result.state.cloudPort}/api`);
    assert.ok(result.state.cloud);
    assert.ok(result.state.desktop);
    return result;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("stack starts cloud and desktop without website dependencies or a website listener", () => {
  startMockStack();
});

test("an independently configured website URL is passed through without starting the website", () => {
  startMockStack({ website: "http://localhost:3131" });
});

test("starting the stack ignores legacy web process records", () => {
  const result = startMockStack({ legacyWeb: true });
  assert.ok(!result.state.web);
});
