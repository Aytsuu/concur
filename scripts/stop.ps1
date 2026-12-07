param(
    [switch]$Docker,
    [Parameter(ValueFromRemainingArguments = $true)] [string[]]$RemainingArguments
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
. (Join-Path $PSScriptRoot 'stack-common.ps1')
$identity = Get-StackIdentity -Root $root
$stateFile = Join-Path $root '.stack\stack.json'
$composeFile = Join-Path $root 'compose.yaml'
$quitDocker = $Docker -or ($RemainingArguments -contains '--docker-quit') -or ($RemainingArguments -contains 'docker')
$unknown = @($RemainingArguments | Where-Object { $_ -and $_ -ne '--docker-quit' -and $_ -ne 'docker' })
if ($unknown.Count) { Write-Error 'Usage: stop.ps1 [-Docker] [--docker-quit]'; exit 1 }
Set-Location -LiteralPath $root

function Test-DockerEngine {
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try { & docker info --format '{{.ServerVersion}}' *> $null; return $LASTEXITCODE -eq 0 }
    finally { $ErrorActionPreference = $previous }
}

try {
    if (Test-Path -LiteralPath $stateFile) {
        $state = Get-Content -Raw -LiteralPath $stateFile | ConvertFrom-Json
        if ($state.project -ne $identity.Project) { throw 'The saved stack state belongs to another worktree; refusing to stop its processes.' }
        foreach ($name in @('desktop', 'ngrok', 'worker', 'cloud')) {
            if (-not $state.PSObject.Properties[$name] -or -not $state.$name) {
                Write-Host "The $name process is not running."
                continue
            }
            $process = Get-TrackedProcess -Record $state.$name
            if ($process) {
                Write-Host "Stopping this worktree $name process..."
                & taskkill.exe /PID $process.Id /T /F | Out-Null
                if ($LASTEXITCODE -ne 0) { throw "Failed to stop the recorded $name process." }
            } else { Write-Host "The recorded $name process is not running." }
            $state.$name = $null
            $state | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $stateFile -Encoding UTF8
        }
        if ($state.mongoPort) { $env:MONGODB_PORT = [string]$state.mongoPort }
    } else {
        Write-Host 'No tracked application processes are running for this worktree.'
        $env:MONGODB_PORT = [string]$identity.MongoPort
    }

    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        if ($quitDocker) { throw 'Docker CLI was not found, so Docker Desktop cannot be stopped.' }
        Write-Host 'Docker CLI was not found; no MongoDB container was stopped.'
        exit 0
    }
    if (Test-DockerEngine) {
        Write-Host "Stopping MongoDB for $($identity.Project); its volume will be kept..."
        & docker compose --project-directory $root -f $composeFile -p $identity.Project stop mongodb
        if ($LASTEXITCODE -ne 0) { throw 'Failed to stop this worktree MongoDB service.' }
    } else { Write-Host 'Docker engine is already stopped.' }
    if ($quitDocker) {
        Write-Host 'Stopping Docker Desktop; this also stops containers from other projects.'
        & docker desktop stop --timeout 180
        if ($LASTEXITCODE -ne 0) { throw 'Failed to stop Docker Desktop.' }
    }
} catch {
    Write-Error $_
    exit 1
}
