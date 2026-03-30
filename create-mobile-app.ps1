# ZenSwap React Native Mobile App Creation Script

Write-Host "=== ZenSwap Mobile App Setup ===" -ForegroundColor Cyan
Write-Host ""

# Check if Node.js is installed
Write-Host "Checking Node.js installation..." -ForegroundColor Yellow
$nodeVersion = node --version 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: Node.js is not installed!" -ForegroundColor Red
    exit 1
}
Write-Host "✓ Node.js is installed: $nodeVersion" -ForegroundColor Green
Write-Host ""

# Navigate to parent directory
$parentDir = Split-Path -Parent $PSScriptRoot
Set-Location $parentDir

Write-Host "Creating React Native app with Expo..." -ForegroundColor Yellow
Write-Host "Location: $parentDir\zenswap-mobile" -ForegroundColor Gray
Write-Host ""

# Create Expo app
npx create-expo-app@latest zenswap-mobile --template blank

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ React Native app created successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Cyan
    Write-Host "1. cd zenswap-mobile" -ForegroundColor Gray
    Write-Host "2. npm install @react-navigation/native @react-navigation/bottom-tabs @react-navigation/stack axios" -ForegroundColor Gray
    Write-Host "3. npm start" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Then scan QR code with Expo Go app on your phone!" -ForegroundColor Yellow
}
else {
    Write-Host "✗ Failed to create app" -ForegroundColor Red
}
