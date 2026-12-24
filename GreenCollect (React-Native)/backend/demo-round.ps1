# For a demo with one phone: this PC plays the collector and drives through Mumbai for about three minutes.
# On the phone, sign in as the resident (accounts: README.md) and look at Home. Start the backend first (.\run.ps1).
# Ctrl+C ends the round, as the End button in the app does.
param([string]$Api = 'http://localhost:8090/api', [int]$SecondsPerStep = 3, [int]$StepsPerPart = 20)
$ErrorActionPreference = 'Stop'

$login = @{ email = 'collector@greencollect.test'; password = 'Demo@1234' } | ConvertTo-Json
$token = (Invoke-RestMethod "$Api/auth/login" -Method Post -ContentType 'application/json' -Body $login).token
$headers = @{ Authorization = "Bearer $token" }
$round = [guid]::NewGuid().ToString()

# Start, Harbour View, Garden Road, Lotus Court
$road = @(@(19.0500, 72.8950), @(19.0620, 72.9010), @(19.0860, 72.9080), @(19.1266, 72.9050))
$dot = [Globalization.CultureInfo]::InvariantCulture

function Send-Position([double]$Latitude, [double]$Longitude) {
    $body = '{{"roundKey":"{0}","latitude":{1},"longitude":{2}}}' -f $round, $Latitude.ToString($dot), $Longitude.ToString($dot)
    Invoke-RestMethod "$Api/collector/position" -Method Put -Headers $headers -ContentType 'application/json' -Body $body | Out-Null
}

try {
    for ($part = 0; $part -lt $road.Count - 1; $part++) {
        for ($i = 0; $i -lt $StepsPerPart; $i++) {
            $f = $i / $StepsPerPart
            $from = $road[$part]; $to = $road[$part + 1]
            Send-Position ($from[0] + ($to[0] - $from[0]) * $f) ($from[1] + ($to[1] - $from[1]) * $f)
            Write-Host "`rPart $($part + 1) of $($road.Count - 1), step $($i + 1) of $StepsPerPart   " -NoNewline
            Start-Sleep -Seconds $SecondsPerStep
        }
    }
    Write-Host "`nArrived. Press Ctrl+C to end the round."
    while ($true) { Send-Position $road[-1][0] $road[-1][1]; Start-Sleep -Seconds 10 }
} finally {
    Invoke-RestMethod "$Api/collector/position?roundKey=$round" -Method Delete -Headers $headers | Out-Null
    Write-Host 'Round ended.'
}
