# Word Ladder Web Application PowerShell Launcher
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "       STARTING WORD LADDER WEB APPLICATION" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

$nodeDir = "$env:LOCALAPPDATA\Programs\node-v20.18.0-win-x64"
if (Test-Path $nodeDir) {
    $env:Path = "$nodeDir;$env:Path"
}

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "[1/3] Starting Python FastAPI Backend Server (Port 8000)..." -ForegroundColor Yellow
$backendJob = Start-Process -FilePath "python" -ArgumentList "$scriptDir\api_server.py" -PassThru -NoNewWindow

Write-Host "[2/3] Starting Next.js Web Frontend (Port 3000)..." -ForegroundColor Green
Set-Location -Path "$scriptDir\frontend"

Start-Sleep -Seconds 6
Start-Process "http://localhost:3000"

npm.cmd run dev
