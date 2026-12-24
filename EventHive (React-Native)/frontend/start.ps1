# Starts the app for Expo Go on port 8095 (8081 is Jenkins, 8083 FoodRescue, 8089 TransitTrack, 8091 GreenCollect, 8093 CampusConnect). Start the backend first (..\backend\run.ps1).
#   .\start.ps1        phone on the same Wi-Fi: scan the QR code in Expo Go
#   .\start.ps1 -Usb   phone on the cable: no Wi-Fi or firewall needed
param([switch]$Usb)

# Keep every temporary file and Expo's own folder off the C: drive
New-Item -ItemType Directory -Force 'D:\tmp', 'D:\expo-home' | Out-Null
$env:TMP = $env:TEMP = 'D:\tmp'
$env:__UNSAFE_EXPO_HOME_DIRECTORY = 'D:\expo-home'
Set-Location $PSScriptRoot

if ($Usb) {
    $adb = 'D:\Android\Sdk\platform-tools\adb.exe'
    & $adb reverse tcp:8095 tcp:8095
    if ($LASTEXITCODE -ne 0) { throw 'No phone found. Plug it in and allow USB debugging.' }
    & $adb reverse tcp:8094 tcp:8094
    Write-Host 'In Expo Go, choose "Enter URL manually" and type: exp://localhost:8095'
    npx expo start --go --port 8095 --localhost
} else {
    npx expo start --go --port 8095 --lan
}
