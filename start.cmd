@echo off
REM DisasterIQ ? Quick Start (Windows)
title DisasterIQ Server - GRIET AIML

echo.
echo   ==========================================
echo       DisasterIQ -- Quick Start
echo       GRIET . AIML . 2026
echo   ==========================================
echo.

cd /d "%~dp0"

set "PY=C:\Users\komur\Python311\python.exe"
if not exist "%PY%" (
    set "PY=python"
)

"%PY%" --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found.
    echo Please make sure Python is installed.
    pause
    exit /b 1
)

echo [1/3] Python environment verified.

REM Free port 5000 if previously held by an old session
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr :5000 ^| findstr LISTENING') do (
    taskkill /F /PID %%a >nul 2>&1
)

if not exist "models\rf_model.pkl" (
    echo [2/3] Training model...
    "%PY%" backend\train_model.py
) else (
    echo [2/3] Model ready.
)

echo [3/3] Starting DisasterIQ on http://localhost:5000 ...
echo        Opening browser in 2 seconds...
echo        Press Ctrl+C to stop.
echo.

start "" cmd /c "ping 127.0.0.1 -n 3 >nul && start http://localhost:5000"
"%PY%" backend\app.py

echo.
echo [INFO] Server stopped.
pause
