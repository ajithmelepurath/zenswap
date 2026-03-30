Write-Host "=== ZenSwap Mobile App Setup ===" -ForegroundColor Cyan
Write-Host ""

# Navigate to parent directory
cd ..

# Create Expo app
Write-Host "Creating React Native app..." -ForegroundColor Yellow
npx create-expo-app@latest zenswap-mobile --template blank

Write-Host ""
Write-Host "✓ Done! Next steps:" -ForegroundColor Green
Write-Host "1. cd zenswap-mobile" -ForegroundColor Gray
Write-Host "2. npm install @react-navigation/native @react-navigation/bottom-tabs @react-navigation/stack axios" -ForegroundColor Gray
Write-Host "3. Copy files from windsurf-project/mobile-app-template to zenswap-mobile" -ForegroundColor Gray
Write-Host "4. npm start" -ForegroundColor Gray
