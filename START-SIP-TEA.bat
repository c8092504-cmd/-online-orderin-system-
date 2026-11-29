@echo off
setlocal
cd /d "%~dp0"
title SIP TEA - Local Development
if not exist "server\.env" (
  copy "server\.env.example" "server\.env" >nul
  echo.
  echo Created server\.env from the example.
  echo IMPORTANT: Edit server\.env and set a unique JWT_SECRET, ADMIN_PASSWORD (12+ chars), MONGODB_URI and real WHATSAPP_NUMBER.
  echo Then run START-SIP-TEA.bat again.
  pause
  exit /b 1
)
if not exist "node_modules\concurrently" (
  echo Installing root development dependency...
  call npm install
  if errorlevel 1 goto :failed
)
if not exist "server\node_modules" (
  echo Installing backend dependencies...
  call npm install --prefix server
  if errorlevel 1 goto :failed
)
if not exist "client\node_modules" (
  echo Installing frontend dependencies...
  call npm install --prefix client
  if errorlevel 1 goto :failed
)
start "SIP TEA Development Server" /D "%~dp0" cmd /k "npm run dev"
timeout /t 5 /nobreak >nul
start "" "http://localhost:5173"
echo SIP TEA is starting. Customer site: http://localhost:5173  Admin: http://localhost:5173/admin/login
exit /b 0
:failed
echo Dependency installation failed. Check your internet connection and Node.js installation.
pause
exit /b 1
