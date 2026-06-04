# Bundled app launcher - starts the packaged Nitro server with the private Node runtime.

$ErrorActionPreference = "Stop"

$appRoot = Resolve-Path (Split-Path -Parent $MyInvocation.MyCommand.Path)
$launcherExe = Join-Path $appRoot "CafeteriaLauncher.exe"
$nodeExe = Join-Path $appRoot "runtimes\node\node.exe"
$firstRunInstall = Join-Path $appRoot "scripts\first-run-install.mjs"
$entry = Join-Path $appRoot "scripts\start-production.mjs"
$pythonExe = Join-Path $appRoot "server\python\.venv\Scripts\python.exe"
$modelRoot = Join-Path $appRoot "models\insightface"

if (Test-Path $launcherExe) {
    Push-Location $appRoot
    try {
        & $launcherExe @args
        exit $LASTEXITCODE
    } finally {
        Pop-Location
    }
}

if (-not (Test-Path $nodeExe)) {
    throw "Bundled Node runtime not found: $nodeExe"
}

if (-not (Test-Path $entry)) {
    throw "Bundled production entrypoint not found: $entry"
}

if (-not (Test-Path $firstRunInstall)) {
    throw "Bundled dependency bootstrap script not found: $firstRunInstall"
}

$env:KIOSK_ROOT = $appRoot
if (Test-Path $pythonExe) {
    $env:KIOSK_PYTHON_EXE = $pythonExe
}
$env:KIOSK_INSIGHTFACE_ROOT = $modelRoot

Push-Location $appRoot
try {
    & $nodeExe $firstRunInstall
    if ($LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }

    & $nodeExe $entry @args
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
