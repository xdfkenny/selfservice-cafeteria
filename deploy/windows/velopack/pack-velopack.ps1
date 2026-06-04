param(
    [string]$RepoRoot = "",
    [string]$PackVersion = "",
    [string]$PackOutputDir = "",
    [string]$VpkPath = "",
    [switch]$SkipBundleBuild,
    [switch]$SkipPackaging
)

$ErrorActionPreference = "Stop"

function Write-Info($message) {
    Write-Host "[velopack] $message" -ForegroundColor Cyan
}

function Write-Ok($message) {
    Write-Host "[velopack] $message" -ForegroundColor Green
}

function Write-Warn($message) {
    Write-Host "[velopack] $message" -ForegroundColor Yellow
}

function Fail($message) {
    throw $message
}

function Remove-BootstrapNodeDependencies($appRoot) {
    foreach ($relativePath in @("node_modules", ".output\node_modules", ".output\server\node_modules", ".bootstrap\node-deps-state.json", ".bootstrap\corepack", ".bootstrap\npm-cache", ".bootstrap\pnpm-home", ".bootstrap\portable-pnpm")) {
        $target = Join-Path $appRoot $relativePath
        if (Test-Path $target) {
            Write-Warn "Removing generated $relativePath before Velopack packaging"
            Remove-Item $target -Recurse -Force
        }
    }
}

function Get-Metadata($path) {
    if (-not (Test-Path $path)) {
        Fail "Velopack metadata file not found: $path"
    }

    return Get-Content $path -Raw | ConvertFrom-Json
}

function Resolve-VpkRunner {
    param(
        [string]$ExplicitPath
    )

    if ($ExplicitPath) {
        if (-not (Test-Path $ExplicitPath)) {
            Fail "Requested vpk path was not found: $ExplicitPath"
        }

        return @{
            FileName = (Resolve-Path $ExplicitPath).Path
            PrefixArgs = @()
        }
    }

    $direct = Get-Command vpk -ErrorAction SilentlyContinue
    if ($direct) {
        return @{
            FileName = $direct.Source
            PrefixArgs = @()
        }
    }

    $toolCandidates = @(
        (Join-Path $env:USERPROFILE ".dotnet\tools\vpk.exe"),
        (Join-Path $RepoRoot ".tools\vpk\vpk.exe")
    )
    foreach ($candidate in $toolCandidates) {
        if (Test-Path $candidate) {
            return @{
                FileName = $candidate
                PrefixArgs = @()
            }
        }
    }

    return $null
}

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $RepoRoot) {
    $RepoRoot = Resolve-Path (Join-Path $scriptDir "..\..\..")
}

$RepoRoot = [System.IO.Path]::GetFullPath($RepoRoot)
$metadata = Get-Metadata (Join-Path $scriptDir "metadata.json")

if (-not $PackVersion) {
    $PackVersion = $metadata.packVersion
}

$bundleOutputDir = Join-Path $RepoRoot $metadata.bundleOutputDir
$bundleRoot = Join-Path $bundleOutputDir "app"
$packOutputDir = if ($PackOutputDir) {
    [System.IO.Path]::GetFullPath((Join-Path $RepoRoot $PackOutputDir))
} else {
    Join-Path $RepoRoot $metadata.packOutputDir
}
$releaseNotesPath = Join-Path $RepoRoot $metadata.releaseNotes
$bundleBuildScript = Join-Path $RepoRoot "deploy\windows\build-bundled-app.ps1"

Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "  Velopack Packaging" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

if (-not (Test-Path $bundleBuildScript)) {
    Fail "Bundled app build script not found: $bundleBuildScript"
}

if (-not $SkipBundleBuild) {
    Write-Info "Building bundled app directory"
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $bundleBuildScript -OutputDir $bundleOutputDir -LauncherVersion $PackVersion
    if ($LASTEXITCODE -ne 0) {
        Fail "Bundled app build failed with exit code $LASTEXITCODE"
    }
}

if (-not (Test-Path $bundleRoot)) {
    Fail "Bundled app directory not found: $bundleRoot"
}

Remove-BootstrapNodeDependencies $bundleRoot

$mainExePath = Join-Path $bundleRoot $metadata.mainExe
if (-not (Test-Path $mainExePath)) {
    Fail "Bundled launcher executable not found: $mainExePath"
}

if ($SkipPackaging) {
    Write-Ok "Bundled app is ready for Velopack packaging at $bundleRoot"
    return
}

$vpk = Resolve-VpkRunner -ExplicitPath $VpkPath
if (-not $vpk) {
    Fail "Velopack CLI was not found. Install the .NET SDK and then run `dotnet tool install -g vpk`, or pass -VpkPath to this script."
}

if (-not (Test-Path $packOutputDir)) {
    New-Item -ItemType Directory -Path $packOutputDir -Force | Out-Null
}

$packArgs = @()
$packArgs += $vpk.PrefixArgs
$packArgs += @(
    "pack",
    "--packId", $metadata.packId,
    "--packVersion", $PackVersion,
    "--packDir", $bundleRoot,
    "--mainExe", $metadata.mainExe,
    "--packAuthors", $metadata.packAuthors,
    "--packTitle", $metadata.packTitle,
    "--outputDir", $packOutputDir,
    "--channel", $metadata.channel,
    "--runtime", $metadata.runtime
)

if ($metadata.skipVeloAppCheck) {
    $packArgs += @("--skipVeloAppCheck", "true")
}

if (Test-Path $releaseNotesPath) {
    $packArgs += @("--releaseNotes", $releaseNotesPath)
}

Write-Info "Running Velopack pack"
Write-Host "       $($vpk.FileName) $($packArgs -join ' ')" -ForegroundColor Gray
& $vpk.FileName @packArgs
if ($LASTEXITCODE -ne 0) {
    Fail "Velopack pack failed with exit code $LASTEXITCODE"
}

Write-Host ""
Write-Host "==========================================" -ForegroundColor Green
Write-Host "  Velopack Package Ready" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Bundle:   $bundleRoot" -ForegroundColor Cyan
Write-Host "Releases: $packOutputDir" -ForegroundColor Cyan
Write-Host ""
