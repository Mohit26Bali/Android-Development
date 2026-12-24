# Starts the app for a real phone running Expo Go. Finds this PC's Wi-Fi address and points the app at the backend on it.
#   powershell -File scripts\start-phone.ps1            (backend on port 8080, Expo on 8083)
param([int]$Port = 8083, [int]$BackendPort = 8080)

$ip = (Get-NetIPAddress -AddressFamily IPv4 |
  Where-Object { $_.InterfaceAlias -match "Wi-Fi|Wireless" -and $_.IPAddress -notlike "169.*" } |
  Select-Object -First 1).IPAddress
if (-not $ip) { Write-Error "No Wi-Fi address found. Connect to Wi-Fi, or set EXPO_PUBLIC_API_URL yourself."; exit 1 }

$env:EXPO_PUBLIC_API_URL = "http://${ip}:$BackendPort"
Write-Host "The app will talk to the backend at $env:EXPO_PUBLIC_API_URL"
npx expo start --port $Port
