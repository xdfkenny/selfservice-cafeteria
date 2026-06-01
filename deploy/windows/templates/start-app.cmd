@echo off
if exist "%~dp0CafeteriaLauncher.exe" (
  "%~dp0CafeteriaLauncher.exe" %*
) else (
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start.ps1" %*
)
