@echo off
chcp 65001 > nul
title Build Self-Contained Installer
cls

echo ==========================================
echo   Self-Contained Installer Build
echo ==========================================
echo.

REM Run the PowerShell build script
powershell -ExecutionPolicy Bypass -File "%~dp0build-self-contained.ps1"

if %ERRORLEVEL% neq 0 (
    echo.
    echo [FAIL] Build failed!
    pause
    exit /b 1
)

echo.
pause
