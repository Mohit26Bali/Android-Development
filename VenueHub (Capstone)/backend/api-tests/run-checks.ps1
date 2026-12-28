# Starts VenueHub on port 8098 with a temporary database (venuehub_apitest), runs one check script, then removes both.
# Usage:  .\run-checks.ps1                                     (all API checks)
#         .\run-checks.ps1 -Test cutoff-check -Cutoff 100      (cancellation cutoff, with a 100-hour rule)
#         .\run-checks.ps1 -Test limits-check -LimitMonth 2     (booking limits; also -LimitWeek, -LimitYear)
#         .\run-checks.ps1 -Test payment-check -Payments true -HoldSeconds 8 -ExpiryCheck 2   (payments: hold, pay, expire, refund)
#         .\run-checks.ps1 -Test razorpay-check -Payments true -Razorpay   (Razorpay logic with MADE-UP keys: no real account, no real money)
#         .\run-checks.ps1 -Test slots-check -TopUpSeconds 3             (the administrator's slot view, making slots, the automatic top-up)
#         .\run-checks.ps1 -Test chat-smoke -Showcase                   (a few REAL questions to Groq: reads D:\groq_key.txt, never prints it, costs almost nothing)
#         .\run-checks.ps1 -Test chat-check                              (the assistant, with a scripted stand-in for the model: no real key, no real quota)
# A test run never reads backend\config\application.properties (your local Groq and Razorpay keys): SPRING_CONFIG_LOCATION points at the packaged settings only.
# Payments are OFF unless -Payments true, so the other checks book and confirm in one step as before.
# Needs the DB_PASSWORD environment variable (MySQL root password). Nothing here stores a password.
param([string]$Test="api-checks",[string]$Cutoff="",[string]$LimitWeek="",[string]$LimitMonth="",[string]$LimitYear="",[string]$Payments="false",[string]$HoldSeconds="",[string]$ExpiryCheck="",[switch]$Razorpay,[switch]$Showcase,[string]$TopUpSeconds="")
$my="C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe"; $env:MYSQL_PWD=$env:DB_PASSWORD
$env:PUSH_ENABLED="false"; if(-not $Showcase){$env:APP_SEED_FACILITY_SET="basic"} else {$env:APP_SEED_FACILITY_SET="showcase"}; $env:SERVER_PORT="8098"; $env:SPRING_CONFIG_LOCATION="classpath:/application.properties"; $env:APP_PAYMENTS_PROVIDER="demo"; if($Test -eq "chat-smoke"){ $k=(Get-Content "D:\groq_key.txt" -Raw).Trim(); $env:APP_CHAT_GROQ_API_KEY=($k -split "[\s=]+")[-1]; $env:APP_CHAT_MODEL="openai/gpt-oss-20b" }; if($Test -like "chat-check"){ $env:APP_CHAT_GROQ_API_KEY="test-key-not-real"; $env:APP_CHAT_GROQ_URL="http://localhost:8099/v1/chat/completions" }; $env:SEED_HISTORY=$(if($Showcase){"true"}else{"false"}); if($Cutoff){$env:APP_CANCELLATION_CUTOFF_HOURS=$Cutoff}; if($LimitWeek){$env:APP_LIMITS_PER_WEEK=$LimitWeek}; if($LimitMonth){$env:APP_LIMITS_PER_MONTH=$LimitMonth}; if($LimitYear){$env:APP_LIMITS_PER_YEAR=$LimitYear}; $env:APP_PAYMENTS_ENABLED=$Payments; if($HoldSeconds){$env:APP_PAYMENTS_HOLD_SECONDS=$HoldSeconds}; if($ExpiryCheck){$env:APP_PAYMENTS_EXPIRY_CHECK_SECONDS=$ExpiryCheck}; if($TopUpSeconds){$env:APP_SLOTS_TOP_UP_SECONDS=$TopUpSeconds}; if($Razorpay){$env:APP_PAYMENTS_PROVIDER='razorpay'; $env:APP_PAYMENTS_RAZORPAY_KEY_ID='rzp_test_fakekey0000001'; $env:APP_PAYMENTS_RAZORPAY_KEY_SECRET='fake_secret_used_only_in_tests'}; $env:DB_URL="jdbc:mysql://localhost:3306/venuehub_apitest?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
# NOTE: SPRING_CONFIG_LOCATION below makes the backend read only the packaged settings, never backend\config\application.properties (your local keys).
# (Setting a variable to "" would DELETE it on Windows, so the file is switched off instead.)
Set-Location "$PSScriptRoot\.."
& $my -uroot -e "DROP DATABASE IF EXISTS venuehub_apitest;"
$pr=Start-Process -FilePath ".\mvnw.cmd" -ArgumentList "spring-boot:run" -RedirectStandardOutput "$PSScriptRoot\run.log" -RedirectStandardError "$PSScriptRoot\run.err" -PassThru -WindowStyle Hidden
for($i=0;$i -lt 80;$i++){Start-Sleep 3; if((Get-Content "$PSScriptRoot\run.log" -Raw -ErrorAction SilentlyContinue) -match 'Demo data ready|APPLICATION FAILED'){break}}
Start-Sleep 5
"--- startup: " + ((Get-Content "$PSScriptRoot\run.log" -Raw) -match 'Started VenueHubApplication')
& powershell -NoProfile -File "$PSScriptRoot\$Test.ps1" 2>&1 | Where-Object { $_ -notlike "PASS*" -or $true }
Get-CimInstance Win32_Process -Filter "Name='java.exe'" | Where-Object {$_.CommandLine -match 'venueHub|VenueHub'} | % { Stop-Process -Id $_.ProcessId -Force }
Stop-Process -Id $pr.Id -Force -ErrorAction SilentlyContinue; Start-Sleep 3
& $my -uroot -e "DROP DATABASE IF EXISTS venuehub_apitest;"
"listeners 8098: " + (Get-NetTCPConnection -LocalPort 8098 -State Listen -ErrorAction SilentlyContinue | Measure-Object).Count
