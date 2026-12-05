@echo off
cd /d "%~dp0"

if not exist "node_modules\pg" (
  echo [Setup] Installing backend dependencies...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo [ERROR] npm install failed. Check network / npm registry and retry.
    pause
    exit /b 1
  )
)

if not exist ".env" (
  if exist ".env.example" (
    copy /Y ".env.example" ".env" >nul
    echo [Setup] Created backend\.env from .env.example. Update PostgreSQL password / tokens in backend\.env if needed.
  )
)

node server.js
if errorlevel 1 (
  echo [ERROR] Backend exited with an error.
  pause
)
