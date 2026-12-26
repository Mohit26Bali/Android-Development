# Starts the app for the Android emulator (10.0.2.2 is how the emulator reaches this PC).
#   powershell -File scripts\start-emulator.ps1
param([int]$Port = 8085, [int]$BackendPort = 8090)

$env:EXPO_PUBLIC_API_URL = "http://10.0.2.2:$BackendPort"
Write-Host "The app will talk to the backend at $env:EXPO_PUBLIC_API_URL"
npx expo start --android --port $Port
