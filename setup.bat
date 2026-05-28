@echo off
chcp 65001 >nul 2>&1
echo ============================================
echo   Starting Script Setup...
echo ============================================
echo.

where powershell >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] PowerShell is required but not found.
    pause
    exit /b 1
)

rem Check if running from a UNC path (CMD.EXE cannot handle UNC current directories)
rem This affects pnpm postinstall scripts and nuxt dev
set "SCRIPT_DIR=%~dp0"
if "%SCRIPT_DIR:~0,2%"=="\\" (
    echo [INFO] UNC path detected: %SCRIPT_DIR%
    echo [INFO] Windows tools have limited UNC path support.
    echo [INFO] Copying project to C:\selfservice-cafeteria...

    rem pushd creates a temporary drive mapping for UNC paths
    pushd "%SCRIPT_DIR%" || (
        echo [ERROR] Cannot access UNC path.
        pause
        exit /b 1
    )

    if exist "C:\selfservice-cafeteria" rmdir /s /q "C:\selfservice-cafeteria" >nul 2>&1
    mkdir "C:\selfservice-cafeteria" >nul 2>&1
    xcopy /E /I /Q /Y "." "C:\selfservice-cafeteria\" >nul
    popd

    if exist "C:\selfservice-cafeteria\setup.ps1" (
        echo [OK] Copied to C:\selfservice-cafeteria
        echo.
        powershell -ExecutionPolicy Bypass -File "C:\selfservice-cafeteria\setup.ps1"
    ) else (
        echo [ERROR] Copy failed. Please copy the folder manually and re-run.
    )
    pause
    exit /b
)

powershell -ExecutionPolicy Bypass -File "%~dp0setup.ps1"
pause
