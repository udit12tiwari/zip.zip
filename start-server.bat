@echo off
title ExpenseApp Server
color 0A

echo ============================================
echo    ExpenseApp - Local Server
echo ============================================
echo.

set PORT=8000
set URL=http://localhost:%PORT%/index.html

:: Check if Python is available
where python >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python not found. Install Python and add to PATH.
    pause
    exit /b 1
)

echo Starting server on %URL%
echo Press Ctrl+C to stop the server.
echo.

:: Open browser after a short delay
start "" "%URL%"

:: Start the HTTP server
python -m http.server %PORT%

pause
