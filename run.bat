@echo off
set "PYTHON_PATH=%LOCALAPPDATA%\Programs\Python\Python312\python.exe"

if exist "%PYTHON_PATH%" (
    "%PYTHON_PATH%" "%~dp0main.py"
) else (
    where py >nul 2>nul
    if %ERRORLEVEL% equ 0 (
        py "%~dp0main.py"
    ) else (
        python "%~dp0main.py"
    )
)
pause
