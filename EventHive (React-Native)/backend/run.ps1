# Starts EventHive: the hackathon apps' own MySQL (data on D:, port 3307, shared with TransitTrack, GreenCollect and CampusConnect) if needed,
# then the API on port 8094.
# Needs the DB_PASSWORD environment variable. Ctrl+C stops the API; .\stop-db.ps1 stops the database for all of them.
param([switch]$DatabaseOnly)
$ErrorActionPreference = 'Stop'

# Keep temporary files off the C: drive
New-Item -ItemType Directory -Force 'D:\tmp' | Out-Null
$env:TMP = $env:TEMP = 'D:\tmp'
$env:JAVA_TOOL_OPTIONS = '-Djava.io.tmpdir=D:/tmp -XX:-UsePerfData'

function Test-Database {
    $client = New-Object System.Net.Sockets.TcpClient
    try { $client.Connect('127.0.0.1', 3307); return $true } catch { return $false } finally { $client.Dispose() }
}

if (-not (Test-Database)) {
    Write-Host 'Starting the database...'
    Start-Process 'C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqld.exe' `
        -ArgumentList '--defaults-file=D:/mysql-transittrack/my.ini' -WindowStyle Hidden
    $tries = 0
    while (-not (Test-Database)) {
        if (++$tries -gt 30) { throw 'The database did not start. See D:\mysql-transittrack\mysql.log' }
        Start-Sleep -Seconds 1
    }
}
if ($DatabaseOnly) { Write-Host 'Database is running on port 3307.'; exit }

Set-Location $PSScriptRoot

# The key that signs login tokens: made once, kept only on this PC (git-ignored)
$secretFile = Join-Path $PSScriptRoot '.jwt-secret'
if (-not (Test-Path $secretFile)) {
    $bytes = New-Object byte[] 48
    $random = [Security.Cryptography.RandomNumberGenerator]::Create()
    $random.GetBytes($bytes)
    $random.Dispose()
    [IO.File]::WriteAllText($secretFile, [Convert]::ToBase64String($bytes))
}
$env:EVENTHIVE_JWT_SECRET = [IO.File]::ReadAllText($secretFile).Trim()

mvn spring-boot:run
