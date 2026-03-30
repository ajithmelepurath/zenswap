@echo off
echo Updating .env file with MongoDB credentials...

(
echo PORT=3006
echo NODE_ENV=development
echo SESSION_SECRET=zenswap_secret_key_change_in_production
echo MONGODB_URI=mongodb+srv://ajithdb:zenswap123@cluster0.sxurauj.mongodb.net/zenswap?retryWrites=true^&w=majority^&appName=Cluster0
echo MAX_FILE_SIZE=5242880
echo MAX_FILES=6
) > .env

echo.
echo ✓ .env file updated successfully!
echo.
echo Now run: node seed-mongodb.js
echo.
pause
