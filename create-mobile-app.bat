@echo off
echo ========================================
echo    ZenSwap Mobile App Setup
echo ========================================
echo.

cd c:\Users\ajith\CascadeProjects

echo [1/5] Creating React Native app with Expo...
call npx create-expo-app@latest zenswap-mobile --template blank

if errorlevel 1 (
    echo ERROR: Failed to create app
    pause
    exit /b 1
)

echo.
echo [2/5] Installing dependencies...
cd zenswap-mobile
call npm install @react-navigation/native @react-navigation/bottom-tabs @react-navigation/stack react-native-screens react-native-safe-area-context axios

if errorlevel 1 (
    echo ERROR: Failed to install dependencies
    pause
    exit /b 1
)

echo.
echo [3/5] Creating project structure...
mkdir src 2>nul
mkdir src\screens 2>nul
mkdir src\components 2>nul
mkdir src\services 2>nul
mkdir src\styles 2>nul

echo.
echo ========================================
echo    SUCCESS! Mobile app created!
echo ========================================
echo.
echo Next steps:
echo 1. Copy template files from:
echo    windsurf-project\mobile-app-template\
echo    to zenswap-mobile\
echo.
echo 2. Update API URL in src\services\api.js
echo    - Run 'ipconfig' to find your IP
echo    - Change to: http://YOUR_IP:3006/api
echo.
echo 3. Start the app:
echo    cd zenswap-mobile
echo    npm start
echo.
echo 4. Scan QR code with Expo Go app on your phone!
echo.
pause
