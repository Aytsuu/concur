function Get-StackIdentity {
    param([Parameter(Mandatory = $true)][string]$Root)

    $path = [IO.Path]::GetFullPath($Root).TrimEnd([char[]]'\/').ToLowerInvariant()
    $sha = [Security.Cryptography.SHA256]::Create()
    try {
        $hash = $sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($path))
    } finally {
        $sha.Dispose()
    }
    $suffix = ([BitConverter]::ToString($hash[0..5]) -replace '-', '').ToLowerInvariant()
    [pscustomobject]@{
        Project = "concur-$suffix"
        MongoPort = 30000 + ([BitConverter]::ToUInt32($hash, 10) % 6000)
        DesktopPort = 40000 + ([BitConverter]::ToUInt32($hash, 14) % 6000)
        CloudPort = 46000 + ([BitConverter]::ToUInt32($hash, 18) % 6000)
    }
}

function Test-LocalPortListening {
    param([Parameter(Mandatory = $true)][int]$Port)

    $client = [Net.Sockets.TcpClient]::new()
    try {
        $connection = $client.BeginConnect('127.0.0.1', $Port, $null, $null)
        if (-not $connection.AsyncWaitHandle.WaitOne(200)) { return $false }
        $client.EndConnect($connection)
        return $true
    } catch {
        return $false
    } finally {
        $client.Dispose()
    }
}

function Get-TrackedProcess {
    param($Record)

    if (-not $Record -or -not $Record.pid -or -not $Record.startTicks) { return $null }
    try {
        $process = Get-Process -Id ([int]$Record.pid) -ErrorAction Stop
        if ($process.StartTime.ToUniversalTime().Ticks -eq [long]$Record.startTicks) { return $process }
    } catch {
        return $null
    }
    return $null
}
