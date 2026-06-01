# Phase 1 - Windows wrapper for the shared production startup script

$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Resolve-Path (Join-Path $scriptDir "..")
$entry = Join-Path $projectRoot "scripts\start-production.mjs"

if (-not (Test-Path $entry)) {
    throw "Production startup script not found: $entry"
}

Push-Location $projectRoot
try {
    & node $entry @args
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
