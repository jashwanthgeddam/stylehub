@echo off
title STYLEHUB Official Storefront
set "ROOT=%~dp0"
set "PATH=%ROOT%node-runtime\node-v22.14.0-win-x64;%PATH%"

echo ========================================================
echo   STYLEHUB - Official Fashion ^& Clothing Store
echo ========================================================
echo.

if not exist "%ROOT%stylehub\client\dist\index.html" (
  echo Building storefront for first launch...
  call "%ROOT%node-runtime\node-v22.14.0-win-x64\npm.cmd" --prefix "%ROOT%stylehub\client" run build
  if errorlevel 1 (
    echo Build failed. Please inspect the error above.
    pause
    exit /b 1
  )
)

echo Starting STYLEHUB server on http://localhost:5000 ...
echo Keep this window open while browsing the website.
echo.
start "" "http://localhost:5000"
node "%ROOT%stylehub\server\server.js"
pause
