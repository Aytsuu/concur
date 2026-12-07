$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
. (Join-Path $PSScriptRoot 'stack-common.ps1')
$identity = Get-StackIdentity -Root $root
$stateDir = Join-Path $root '.stack'
$stateFile = Join-Path $stateDir 'stack.json'
$composeFile = Join-Path $root 'compose.yaml'
$startedCloud = $false
$startedDesktop = $false
$startedWorker = $false
$startedNgrok = $false
Set-Location -LiteralPath $root

function Test-DockerEngine {
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try { & docker info --format '{{.ServerVersion}}' *> $null; return $LASTEXITCODE -eq 0 }
    finally { $ErrorActionPreference = $previous }
}

function Invoke-Compose {
    param([string[]]$Arguments, [switch]$Quiet)
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        if ($Quiet) { & docker compose --project-directory $root -f $composeFile -p $identity.Project @Arguments *> $null }
        else { & docker compose --project-directory $root -f $composeFile -p $identity.Project @Arguments | Out-Host }
        return $LASTEXITCODE
    } finally { $ErrorActionPreference = $previous }
}

function Get-PublishedMongoPort {
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $result = & docker compose --project-directory $root -f $composeFile -p $identity.Project port mongodb 27017 2>$null
        if ($LASTEXITCODE -eq 0 -and "$result" -match ':(\d+)\s*$') { return [int]$Matches[1] }
        return $null
    } finally { $ErrorActionPreference = $previous }
}

function Find-FreePort {
    param([int]$Preferred, [int]$Start, [int]$End)
    if ($Preferred -lt $Start -or $Preferred -gt $End) { throw "Invalid port $Preferred in stack state." }
    $size = $End - $Start + 1
    for ($offset = 0; $offset -lt $size; $offset++) {
        $port = $Start + (($Preferred - $Start + $offset) % $size)
        if (-not (Test-LocalPortListening -Port $port)) { return $port }
    }
    throw "No free port is available in $Start-$End."
}

function Save-StackState {
    $state | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $stateFile -Encoding UTF8
}

function Get-WebsiteUrl {
    param([string]$Name, [string]$EnvFile)
    $value = [Environment]::GetEnvironmentVariable($Name, 'Process')
    if ($value) { return $value }
    if (Test-Path -LiteralPath $EnvFile) {
        $line = Select-String -LiteralPath $EnvFile -Pattern "^\s*$Name\s*=\s*(.*?)\s*$" | Select-Object -First 1
        if ($line) {
            $value = $line.Matches[0].Groups[1].Value.Trim().Trim('"').Trim("'")
            if ($value) { return $value }
        }
    }
    return 'http://localhost:3000'
}

function Get-CloudSetting {
    param([string]$Name)
    $value = [Environment]::GetEnvironmentVariable($Name, 'Process')
    if ($value) { return $value }
    $envFile = Join-Path $root 'apps\cloud\.env.local'
    if (Test-Path -LiteralPath $envFile) {
        $line = Select-String -LiteralPath $envFile -Pattern "^\s*$Name\s*=\s*(.*?)\s*$" | Select-Object -Last 1
        if ($line) { return $line.Matches[0].Groups[1].Value.Trim().Trim('"').Trim("'") }
    }
    return $null
}

# Cloud-only configuration must not be inherited by either public frontend.
function Start-FrontendProcess {
    param([hashtable]$Parameters)
    $saved = @{}
    $names = @('MONGODB_URI', 'MONGODB_DATABASE', 'BETTER_AUTH_SECRET', 'BETTER_AUTH_URL',
        'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'CREDENTIAL_ENCRYPTION_KEY', 'CONCUR_WEBHOOK_ENCRYPTION_KEY',
        'INNGEST_EVENT_KEY', 'INNGEST_SIGNING_KEY', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY')
    try {
        foreach ($name in $names) {
            $value = [Environment]::GetEnvironmentVariable($name, 'Process')
            if ($null -ne $value) {
                $saved[$name] = $value
                [Environment]::SetEnvironmentVariable($name, $null, 'Process')
            }
        }
        Start-Process @Parameters
    } finally {
        foreach ($name in $saved.Keys) { [Environment]::SetEnvironmentVariable($name, $saved[$name], 'Process') }
    }
}

try {
    foreach ($command in @('docker', 'node.exe')) {
        if (-not (Get-Command $command -ErrorAction SilentlyContinue)) { throw "$command is required but was not found on PATH." }
    }
    $cloudNext = Join-Path $root 'apps\cloud\node_modules\next\dist\bin\next'
    if (-not (Test-Path -LiteralPath $cloudNext)) { throw 'Cloud dependencies are missing. Run pnpm install first.' }
    $tauri = Join-Path $root 'apps\desktop\node_modules\@tauri-apps\cli\tauri.js'
    if (-not (Test-Path -LiteralPath $tauri)) { throw 'The Tauri CLI is not installed. Run pnpm install first.' }
    $publicUrl = Get-CloudSetting -Name 'CONCUR_PUBLIC_URL'
    if ($publicUrl) {
        $publicUri = $null
        if (-not [Uri]::TryCreate($publicUrl, [UriKind]::Absolute, [ref]$publicUri) -or
            $publicUri.Scheme -ne 'https' -or $publicUri.UserInfo -or $publicUri.AbsolutePath -ne '/' -or $publicUri.Query -or $publicUri.Fragment) {
            throw 'CONCUR_PUBLIC_URL must be an HTTPS origin without credentials, path, query, or fragment.'
        }
        $publicUrl = $publicUri.GetLeftPart([UriPartial]::Authority)
        $ngrokCommand = Get-Command ngrok.exe -ErrorAction SilentlyContinue
        if (-not $ngrokCommand) { throw 'ngrok is required when CONCUR_PUBLIC_URL is configured.' }
    }
    $webhookKey = Get-CloudSetting -Name 'CONCUR_WEBHOOK_ENCRYPTION_KEY'
    if ($publicUrl -and -not $webhookKey) { throw 'Set CONCUR_WEBHOOK_ENCRYPTION_KEY in apps/cloud/.env.local before enabling the public MCP endpoint.' }
    if ($webhookKey) {
        try { $keyBytes = [Convert]::FromBase64String($webhookKey) } catch { throw 'CONCUR_WEBHOOK_ENCRYPTION_KEY must be base64-encoded 32-byte key material.' }
        if ($keyBytes.Length -ne 32) { throw 'CONCUR_WEBHOOK_ENCRYPTION_KEY must be base64-encoded 32-byte key material.' }
        $env:CONCUR_WEBHOOK_ENCRYPTION_KEY = $webhookKey
    }
    if (-not (Get-Command cargo.exe -ErrorAction SilentlyContinue)) {
        $cargoBin = Join-Path $env:USERPROFILE '.cargo\bin'
        if (-not (Test-Path -LiteralPath (Join-Path $cargoBin 'cargo.exe'))) { throw 'Cargo is required for the desktop app. Install Rust with rustup and restart your terminal.' }
        $env:PATH = "$cargoBin;$env:PATH"
    }
    New-Item -ItemType Directory -Force -Path $stateDir | Out-Null
    $state = [ordered]@{ project = $identity.Project; cloudPort = [int]$identity.CloudPort; mongoPort = [int]$identity.MongoPort; desktopPort = [int]$identity.DesktopPort; publicUrl = $publicUrl; cloud = $null; desktop = $null; worker = $null; ngrok = $null }
    if (Test-Path -LiteralPath $stateFile) {
        $old = Get-Content -Raw -LiteralPath $stateFile | ConvertFrom-Json
        if ($old.project -ne $identity.Project) { throw 'The saved stack state belongs to another worktree; inspect .stack/stack.json.' }
        if ($old.cloudPort) { $state.cloudPort = [int]$old.cloudPort }
        if ($old.mongoPort) { $state.mongoPort = [int]$old.mongoPort }
        if ($old.desktopPort) { $state.desktopPort = [int]$old.desktopPort }
        if ($old.cloud) { $state.cloud = $old.cloud }
        if ($old.desktop) { $state.desktop = $old.desktop }
        if ($old.worker) { $state.worker = $old.worker }
        if ($old.ngrok) { $state.ngrok = $old.ngrok }
        if (($old.publicUrl -ne $publicUrl) -and ((Get-TrackedProcess -Record $old.cloud) -or (Get-TrackedProcess -Record $old.desktop) -or (Get-TrackedProcess -Record $old.ngrok))) {
            throw 'The public cloud origin changed while this worktree stack is running. Run make stack stop, then make stack run.'
        }
    }

    if (-not (Test-DockerEngine)) {
        Write-Host 'Starting Docker Desktop...'
        & docker desktop start --timeout 180
        if ($LASTEXITCODE -ne 0) { throw 'Docker Desktop failed to start.' }
        $deadline = (Get-Date).AddSeconds(180)
        while (-not (Test-DockerEngine)) {
            if ((Get-Date) -ge $deadline) { throw 'Timed out waiting for Docker Desktop.' }
            Start-Sleep -Seconds 2
        }
    }

    $previousMongoPort = $state.mongoPort
    $env:MONGODB_PORT = [string]$state.mongoPort
    $published = Get-PublishedMongoPort
    if ($published) {
        if ($published -lt 30000 -or $published -gt 35999) { throw 'The existing MongoDB container uses an unexpected host port; inspect it before continuing.' }
        $state.mongoPort = $published
    } else {
        $state.mongoPort = Find-FreePort -Preferred $state.mongoPort -Start 30000 -End 35999
    }
    $env:MONGODB_PORT = [string]$state.mongoPort

    $cloudProcess = if ($state.cloud) { Get-TrackedProcess -Record $state.cloud } else { $null }
    $desktopProcess = if ($state.desktop) { Get-TrackedProcess -Record $state.desktop } else { $null }
    $workerProcess = if ($state.worker) { Get-TrackedProcess -Record $state.worker } else { $null }
    $ngrokProcess = if ($state.ngrok) { Get-TrackedProcess -Record $state.ngrok } else { $null }
    if ($cloudProcess -and ($state.mongoPort -ne $previousMongoPort -or [int]$state.cloud.mongoPort -ne $state.mongoPort)) {
        throw 'MongoDB port changed while this worktree cloud server is running. Run make stack stop, then make stack run.'
    }
    if ($workerProcess -and [int]$state.worker.mongoPort -ne $state.mongoPort) {
        throw 'MongoDB port changed while this worktree delivery worker is running. Run make stack stop, then make stack run.'
    }
    if (-not $cloudProcess) {
        $state.cloud = $null
        $state.cloudPort = Find-FreePort -Preferred $state.cloudPort -Start 46000 -End 51999
    }
    if ($desktopProcess -and [int]$state.desktop.cloudPort -ne $state.cloudPort) {
        throw 'The cloud port changed while this worktree desktop app is running. Run make stack stop, then make stack run.'
    }
    if ($ngrokProcess -and [int]$state.ngrok.cloudPort -ne $state.cloudPort) {
        throw 'The cloud port changed while this worktree ngrok endpoint is running. Run make stack stop, then make stack run.'
    }
    if (-not $desktopProcess) {
        $state.desktop = $null
        $state.desktopPort = Find-FreePort -Preferred $state.desktopPort -Start 40000 -End 45999
    }
    Save-StackState

    Write-Host "Starting MongoDB for $($identity.Project) on 127.0.0.1:$($state.mongoPort)..."
    if ((Invoke-Compose -Arguments @('up', '-d', 'mongodb')) -ne 0) { throw 'MongoDB failed to start.' }
    $init = "try { rs.status(); } catch (e) { if (e.code !== 94 && e.codeName !== 'NotYetInitialized') throw e; rs.initiate({_id:'rs0',members:[{_id:0,host:'127.0.0.1:27017'}]}); } if (!db.hello().isWritablePrimary) quit(1);"
    Write-Host 'Waiting for MongoDB replica set...'
    $deadline = (Get-Date).AddSeconds(120)
    do {
        $result = Invoke-Compose -Arguments @('exec', '-T', 'mongodb', 'mongosh', '--quiet', '--host', '127.0.0.1', '--eval', $init) -Quiet
        if ($result -eq 0) { break }
        if ((Get-Date) -ge $deadline) { throw 'MongoDB did not become a writable primary. Check Docker Compose logs.' }
        Start-Sleep -Seconds 2
    } while ($true)

    $env:MONGODB_URI = "mongodb://127.0.0.1:$($state.mongoPort)/?replicaSet=rs0&directConnection=true"
    $env:CONCUR_STACK_ID = $identity.Project
    $database = Get-CloudSetting -Name 'MONGODB_DATABASE'
    $env:MONGODB_DATABASE = if ($database) { $database } else { 'concur' }
    $cloudOrigin = if ($publicUrl) { $publicUrl } else { "http://localhost:$($state.cloudPort)" }
    $env:MCP_AUTH_ENABLED = if ($publicUrl) { 'true' } else { 'false' }
    if ($publicUrl) { $env:CONCUR_PUBLIC_URL = $publicUrl }
    if (-not $cloudProcess) {
        $env:BETTER_AUTH_URL = $cloudOrigin
        $env:APP_URL = $env:BETTER_AUTH_URL
        $env:WEBSITE_URL = Get-WebsiteUrl -Name 'WEBSITE_URL' -EnvFile (Join-Path $root 'apps\cloud\.env.local')
        Write-Host "Starting cloud server on port $($state.cloudPort)..."
        $node = (Get-Command node.exe).Source
        $cloudProcess = Start-Process -FilePath $node -ArgumentList @("`"$cloudNext`"", 'dev', '--hostname', '127.0.0.1', '--port', "$($state.cloudPort)") -WorkingDirectory (Join-Path $root 'apps\cloud') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $stateDir 'cloud.log') -RedirectStandardError (Join-Path $stateDir 'cloud-error.log')
        $state.cloud = [ordered]@{ pid = $cloudProcess.Id; startTicks = $cloudProcess.StartTime.ToUniversalTime().Ticks; mongoPort = $state.mongoPort }
        $startedCloud = $true
        Save-StackState
    } else { Write-Host 'The recorded cloud dev server is already running.' }

    $deadline = (Get-Date).AddSeconds(180)
    do {
        if (-not (Get-TrackedProcess -Record $state.cloud)) { throw 'The cloud server exited. Check .stack/cloud-error.log and .stack/cloud.log.' }
        try {
            $response = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$($state.cloudPort)/api/health" -TimeoutSec 3
            if ($response.StatusCode -eq 200) { break }
        } catch { }
        if ((Get-Date) -ge $deadline) { throw 'The cloud server did not become ready. Check .stack/cloud-error.log and .stack/cloud.log.' }
        Start-Sleep -Seconds 1
    } while ($true)

    if ($webhookKey -and -not $workerProcess) {
        $worker = Join-Path $root 'apps\cloud\src\infrastructure\delivery\worker.mjs'
        if (-not (Test-Path -LiteralPath $worker)) { throw 'Delivery worker is missing; ensure the workspace is fully installed.' }
        Write-Host 'Starting the delivery worker...'
        $workerProcess = Start-Process -FilePath (Get-Command node.exe).Source -ArgumentList @('--env-file-if-exists=.env.local', "`"$worker`"") -WorkingDirectory (Join-Path $root 'apps\cloud') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $stateDir 'worker.log') -RedirectStandardError (Join-Path $stateDir 'worker-error.log')
        $state.worker = [ordered]@{ pid = $workerProcess.Id; startTicks = $workerProcess.StartTime.ToUniversalTime().Ticks; mongoPort = $state.mongoPort }
        $startedWorker = $true
        Save-StackState
        Start-Sleep -Milliseconds 500
        if (-not (Get-TrackedProcess -Record $state.worker)) { throw 'The delivery worker exited. Check .stack/worker-error.log.' }
    }

    if ($publicUrl -and -not $ngrokProcess) {
        Write-Host 'Starting the worktree ngrok endpoint...'
        $ngrokPath = if ($ngrokCommand.Source) { $ngrokCommand.Source } else { $ngrokCommand.Name }
        $ngrokProcess = Start-FrontendProcess -Parameters @{
            FilePath = $ngrokPath; ArgumentList = @('http', "http://127.0.0.1:$($state.cloudPort)", '--url', $publicUrl, '--inspect=false', '--log', 'stdout')
            WorkingDirectory = $root; WindowStyle = 'Hidden'; PassThru = $true
            RedirectStandardOutput = (Join-Path $stateDir 'ngrok.log'); RedirectStandardError = (Join-Path $stateDir 'ngrok-error.log')
        }
        $state.ngrok = [ordered]@{ pid = $ngrokProcess.Id; startTicks = $ngrokProcess.StartTime.ToUniversalTime().Ticks; cloudPort = $state.cloudPort }
        $startedNgrok = $true
        Save-StackState
    }
    if ($publicUrl) {
        $deadline = (Get-Date).AddSeconds(45)
        do {
            if (-not (Get-TrackedProcess -Record $state.ngrok)) { throw 'ngrok exited. Check .stack/ngrok-error.log; the hostname may be in use by another worktree.' }
            try {
                $response = Invoke-WebRequest -UseBasicParsing -Uri "$publicUrl/api/health" -TimeoutSec 3 -Headers @{ 'ngrok-skip-browser-warning' = '1' }
                if ($response.StatusCode -eq 200 -and $response.Headers['X-Concur-Stack'] -eq $identity.Project) { break }
            } catch { }
            if ((Get-Date) -ge $deadline) { throw 'The ngrok endpoint did not become ready. Check .stack/ngrok.log; the hostname may be in use by another worktree.' }
            Start-Sleep -Seconds 1
        } while ($true)
    }

    if (-not $desktopProcess) {
        Write-Host "Starting the desktop app (Vite port $($state.desktopPort))..."
        $env:CONCUR_DESKTOP_PORT = [string]$state.desktopPort
        $env:VITE_CONCUR_WEBSITE_URL = Get-WebsiteUrl -Name 'VITE_CONCUR_WEBSITE_URL' -EnvFile (Join-Path $root 'apps\desktop\.env.local')
        $env:VITE_CONCUR_CLOUD_URL = $cloudOrigin
        $env:CONCUR_CLOUD_URL = $env:VITE_CONCUR_CLOUD_URL
        $env:VITE_CONCUR_API_URL = "$($env:VITE_CONCUR_CLOUD_URL)/api"
        $override = Join-Path $stateDir 'tauri.dev.json'
        @{ build = @{ devUrl = "http://127.0.0.1:$($state.desktopPort)" } } | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath $override -Encoding ASCII
        $desktopProcess = Start-FrontendProcess -Parameters @{
            FilePath = (Get-Command node.exe).Source; ArgumentList = @("`"$tauri`"", 'dev', '--config', "`"$override`"")
            WorkingDirectory = (Join-Path $root 'apps\desktop'); WindowStyle = 'Hidden'; PassThru = $true
            RedirectStandardOutput = (Join-Path $stateDir 'desktop.log'); RedirectStandardError = (Join-Path $stateDir 'desktop-error.log')
        }
        $state.desktop = [ordered]@{ pid = $desktopProcess.Id; startTicks = $desktopProcess.StartTime.ToUniversalTime().Ticks; cloudPort = $state.cloudPort }
        $startedDesktop = $true
        Save-StackState
    } else { Write-Host 'The recorded desktop dev process is already running.' }

    $deadline = (Get-Date).AddSeconds(600)
    $desktopLog = Join-Path $stateDir 'desktop-error.log'
    do {
        if (-not (Get-TrackedProcess -Record $state.desktop)) { throw 'The desktop dev process exited. Check .stack/desktop-error.log and .stack/desktop.log.' }
        $nativeApp = @(Get-Process -Name 'concur-desktop' -ErrorAction SilentlyContinue | Where-Object {
            try { $_.StartTime.ToUniversalTime().Ticks -ge [long]$state.desktop.startTicks } catch { $false }
        })
        $launchRecorded = (Test-Path -LiteralPath $desktopLog) -and ((Get-Content -Raw -LiteralPath $desktopLog) -match 'Running[^\r\n]*concur-desktop(?:\.exe)?')
        if ($launchRecorded -and $nativeApp.Count -gt 0 -and (Test-LocalPortListening -Port $state.desktopPort)) { break }
        if ((Get-Date) -ge $deadline) { throw 'The desktop app did not start. Check .stack/desktop-error.log and .stack/desktop.log.' }
        Start-Sleep -Seconds 1
    } while ($true)
    Write-Host "Cloud: $cloudOrigin"
    Write-Host "MongoDB: 127.0.0.1:$($state.mongoPort) (project $($identity.Project))"
    Write-Host "Desktop app started (frontend port $($state.desktopPort))."
} catch {
    $failure = $_
    if ($startedDesktop -and $state.desktop) {
        try {
            $process = Get-TrackedProcess -Record $state.desktop
            if ($process) {
                & taskkill.exe /PID $process.Id /T /F | Out-Null
                if ($LASTEXITCODE -ne 0) { throw 'Failed to stop the newly started desktop process.' }
            }
            $state.desktop = $null
            Save-StackState
        } catch { Write-Warning "Desktop cleanup failed; run make stack stop. $($_.Exception.Message)" }
    }
    foreach ($name in @('ngrok', 'worker')) {
        $started = if ($name -eq 'ngrok') { $startedNgrok } else { $startedWorker }
        if ($started -and $state.$name) {
            try {
                $process = Get-TrackedProcess -Record $state.$name
                if ($process) {
                    & taskkill.exe /PID $process.Id /T /F | Out-Null
                    if ($LASTEXITCODE -ne 0) { throw "Failed to stop the newly started $name process." }
                }
                $state.$name = $null
                Save-StackState
            } catch { Write-Warning "$name cleanup failed; run make stack stop. $($_.Exception.Message)" }
        }
    }
    if ($startedCloud -and $state.cloud) {
        try {
            $process = Get-TrackedProcess -Record $state.cloud
            if ($process) {
                & taskkill.exe /PID $process.Id /T /F | Out-Null
                if ($LASTEXITCODE -ne 0) { throw 'Failed to stop the newly started cloud server.' }
            }
            $state.cloud = $null
            Save-StackState
        } catch { Write-Warning "Cloud server cleanup failed; run make stack stop. $($_.Exception.Message)" }
    }
    Write-Error $failure
    exit 1
}
