$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
. (Join-Path $PSScriptRoot 'stack-common.ps1')
$identity = Get-StackIdentity -Root $root
$stateDir = Join-Path $root '.stack'
$stateFile = Join-Path $stateDir 'stack.json'
$composeFile = Join-Path $root 'compose.yaml'
$startedWeb = $false
$startedDesktop = $false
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

try {
    foreach ($command in @('docker', 'node.exe')) {
        if (-not (Get-Command $command -ErrorAction SilentlyContinue)) { throw "$command is required but was not found on PATH." }
    }
    $next = Join-Path $root 'apps\web\node_modules\next\dist\bin\next'
    if (-not (Test-Path -LiteralPath $next)) { throw 'Next.js is not installed. Run pnpm install first.' }
    $tauri = Join-Path $root 'apps\desktop\node_modules\@tauri-apps\cli\tauri.js'
    if (-not (Test-Path -LiteralPath $tauri)) { throw 'The Tauri CLI is not installed. Run pnpm install first.' }
    if (-not (Get-Command cargo.exe -ErrorAction SilentlyContinue)) {
        $cargoBin = Join-Path $env:USERPROFILE '.cargo\bin'
        if (-not (Test-Path -LiteralPath (Join-Path $cargoBin 'cargo.exe'))) { throw 'Cargo is required for the desktop app. Install Rust with rustup and restart your terminal.' }
        $env:PATH = "$cargoBin;$env:PATH"
    }
    New-Item -ItemType Directory -Force -Path $stateDir | Out-Null
    $state = [ordered]@{ project = $identity.Project; webPort = [int]$identity.WebPort; mongoPort = [int]$identity.MongoPort; desktopPort = [int]$identity.DesktopPort; web = $null; desktop = $null }
    if (Test-Path -LiteralPath $stateFile) {
        $old = Get-Content -Raw -LiteralPath $stateFile | ConvertFrom-Json
        if ($old.project -ne $identity.Project) { throw 'The saved stack state belongs to another worktree; inspect .stack/stack.json.' }
        if ($old.webPort) { $state.webPort = [int]$old.webPort }
        if ($old.mongoPort) { $state.mongoPort = [int]$old.mongoPort }
        if ($old.desktopPort) { $state.desktopPort = [int]$old.desktopPort }
        if ($old.web) { $state.web = $old.web }
        if ($old.desktop) { $state.desktop = $old.desktop }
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

    $webProcess = if ($state.web) { Get-TrackedProcess -Record $state.web } else { $null }
    $desktopProcess = if ($state.desktop) { Get-TrackedProcess -Record $state.desktop } else { $null }
    if ($webProcess -and $state.mongoPort -ne $previousMongoPort) {
        throw 'MongoDB port changed while this worktree web server is running. Run make stack stop, then make stack run.'
    }
    if (-not $webProcess) {
        $state.web = $null
        $state.webPort = Find-FreePort -Preferred $state.webPort -Start 20000 -End 25999
    }
    if ($desktopProcess -and $state.desktop.webPort -ne $state.webPort) {
        throw 'The web port changed while this worktree desktop app is running. Run make stack stop, then make stack run.'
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
    if (-not $env:MONGODB_DATABASE) {
        $envFile = Join-Path $root 'apps\web\.env.local'
        if (Test-Path -LiteralPath $envFile) {
            $line = Select-String -LiteralPath $envFile -Pattern '^\s*MONGODB_DATABASE\s*=\s*([^#\r\n]+)' | Select-Object -First 1
            if ($line) { $env:MONGODB_DATABASE = $line.Matches[0].Groups[1].Value.Trim().Trim('"').Trim("'") }
        }
        if (-not $env:MONGODB_DATABASE) { $env:MONGODB_DATABASE = 'concur' }
    }
    $env:BETTER_AUTH_URL = "http://localhost:$($state.webPort)"
    if (-not $webProcess) {
        Write-Host "Starting web dev server on port $($state.webPort)..."
        $node = (Get-Command node.exe).Source
        $webProcess = Start-Process -FilePath $node -ArgumentList @("`"$next`"", 'dev', '--hostname', '127.0.0.1', '--port', "$($state.webPort)") -WorkingDirectory (Join-Path $root 'apps\web') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $stateDir 'web.log') -RedirectStandardError (Join-Path $stateDir 'web-error.log')
        $state.web = [ordered]@{ pid = $webProcess.Id; startTicks = $webProcess.StartTime.ToUniversalTime().Ticks }
        $startedWeb = $true
        Save-StackState
    } else { Write-Host 'The recorded web dev server is already running.' }

    $deadline = (Get-Date).AddSeconds(180)
    do {
        if (-not (Get-TrackedProcess -Record $state.web)) { throw 'The web server exited. Check .stack/web-error.log and .stack/web.log.' }
        try {
            $response = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$($state.webPort)/" -TimeoutSec 3
            if ($response.StatusCode -eq 200) { break }
        } catch { }
        if ((Get-Date) -ge $deadline) { throw 'The web server did not become ready. Check .stack/web-error.log and .stack/web.log.' }
        Start-Sleep -Seconds 1
    } while ($true)
    if (-not $desktopProcess) {
        Write-Host "Starting the desktop app (Vite port $($state.desktopPort))..."
        $env:CONCUR_DESKTOP_PORT = [string]$state.desktopPort
        $env:VITE_CONCUR_WEB_URL = "http://localhost:$($state.webPort)"
        $env:VITE_CONCUR_API_URL = "$($env:VITE_CONCUR_WEB_URL)/api"
        $override = Join-Path $stateDir 'tauri.dev.json'
        @{ build = @{ devUrl = "http://127.0.0.1:$($state.desktopPort)" } } | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath $override -Encoding ASCII
        $desktopProcess = Start-Process -FilePath (Get-Command node.exe).Source -ArgumentList @("`"$tauri`"", 'dev', '--config', "`"$override`"") -WorkingDirectory (Join-Path $root 'apps\desktop') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $stateDir 'desktop.log') -RedirectStandardError (Join-Path $stateDir 'desktop-error.log')
        $state.desktop = [ordered]@{ pid = $desktopProcess.Id; startTicks = $desktopProcess.StartTime.ToUniversalTime().Ticks; webPort = $state.webPort }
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
    Write-Host "Web: http://localhost:$($state.webPort)"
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
    if ($startedWeb -and $state.web) {
        try {
            $process = Get-TrackedProcess -Record $state.web
            if ($process) {
                & taskkill.exe /PID $process.Id /T /F | Out-Null
                if ($LASTEXITCODE -ne 0) { throw 'Failed to stop the newly started web server.' }
            }
            $state.web = $null
            Save-StackState
        } catch { Write-Warning "Web server cleanup failed; run make stack stop. $($_.Exception.Message)" }
    }
    Write-Error $failure
    exit 1
}
