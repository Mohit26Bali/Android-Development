# Starts VenueHub on port 8098 with a temporary database (venuehub_apitest), runs one check script, then removes both.
# Usage:  .\run-checks.ps1                                     (all API checks)
#         .\run-checks.ps1 -Test cutoff-check -Cutoff 100      (cancellation cutoff, with a 100-hour rule)
# Needs the DB_PASSWORD environment variable (MySQL root password). Nothing here stores a password.
param([string]$Test="api-checks",[string]$Cutoff="")
$my="C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe"; $env:MYSQL_PWD=$env:DB_PASSWORD
$env:PUSH_ENABLED="false"; $env:SERVER_PORT="8098"; if($Cutoff){$env:APP_CANCELLATION_CUTOFF_HOURS=$Cutoff}; $env:DB_URL="jdbc:mysql://localhost:3306/venuehub_apitest?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
Set-Location "$PSScriptRoot\.."
& $my -uroot -e "DROP DATABASE IF EXISTS venuehub_apitest;"
$pr=Start-Process -FilePath ".\mvnw.cmd" -ArgumentList "spring-boot:run" -RedirectStandardOutput "$PSScriptRoot\run.log" -RedirectStandardError "$PSScriptRoot\run.err" -PassThru -WindowStyle Hidden
for($i=0;$i -lt 80;$i++){Start-Sleep 3; if((Get-Content "$PSScriptRoot\run.log" -Raw -ErrorAction SilentlyContinue) -match 'Started VenueHubApplication|APPLICATION FAILED'){break}}
Start-Sleep 5
"--- startup: " + ((Get-Content "$PSScriptRoot\run.log" -Raw) -match 'Started VenueHubApplication')
& powershell -NoProfile -File "$PSScriptRoot\$Test.ps1" 2>&1 | Where-Object { $_ -notlike "PASS*" -or $true }
Get-CimInstance Win32_Process -Filter "Name='java.exe'" | Where-Object {$_.CommandLine -match 'venueHub|VenueHub'} | % { Stop-Process -Id $_.ProcessId -Force }
Stop-Process -Id $pr.Id -Force -ErrorAction SilentlyContinue; Start-Sleep 3
& $my -uroot -e "DROP DATABASE IF EXISTS venuehub_apitest;"
"listeners 8098: " + (Get-NetTCPConnection -LocalPort 8098 -State Listen -ErrorAction SilentlyContinue | Measure-Object).Count
