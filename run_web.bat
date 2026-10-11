@echo off
setlocal enabledelayedexpansion
title Word Ladder Web App

echo ========================================================
echo        STARTING WORD LADDER WEB APPLICATION
echo ========================================================
echo.

set "NODE_DIR=%LOCALAPPDATA%\Programs\node-v20.18.0-win-x64"
if exist "%NODE_DIR%" (
    set "PATH=%NODE_DIR%;%PATH%"
)

echo [1/3] Starting Python FastAPI Backend Server (Port 8000)...
start /b "" python "%~dp0api_server.py"

echo [2/3] Starting Next.js Web Frontend (Port 3000)...
cd /d "%~dp0frontend"

echo [3/3] Opening Browser...
timeout /t 3 /nobreak >nul
start http://localhost:3000

call npm run dev

pause
