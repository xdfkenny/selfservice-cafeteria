# Build script to create self-contained installer
# This script bundles the entire package folder into the .exe

param(
    [string]$ScriptRoot = "",
    [string]$SourceDir = "",
    [string]$InstallerDir = "",
    [string]$OutputDir = ""
)

# Auto-detect paths relative to this script's location
if (-not $ScriptRoot) {
    $ScriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
}
if (-not $InstallerDir) {
    $InstallerDir = $ScriptRoot
}
if (-not $SourceDir) {
    $SourceDir = Split-Path -Parent $ScriptRoot
}
if (-not $OutputDir) {
    $OutputDir = Join-Path $SourceDir "dist"
}

$ErrorActionPreference = "Stop"

function Write-Info { param($msg) Write-Host "[INFO] $msg" -ForegroundColor Cyan }
function Write-Ok { param($msg) Write-Host "  [OK] $msg" -ForegroundColor Green }
function Write-Warn { param($msg) Write-Host "  [WARN] $msg" -ForegroundColor Yellow }
function Write-Fail { param($msg) Write-Host "  [FAIL] $msg" -ForegroundColor Red; exit 1 }

try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch { }
try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls13 } catch { }
[Net.ServicePointManager]::ServerCertificateValidationCallback = { $true }

$NODE_VERSION = "22.14.0"
$PNPM_VERSION = "11.4.0"
$PYTHON_VERSION = "3.12.9"
$ASSET_CACHE_DIR = Join-Path $InstallerDir ".asset-cache"

function Test-NonEmptyFile {
    param([string]$Path)

    if (-not (Test-Path $Path)) {
        return $false
    }

    try {
        return (Get-Item $Path).Length -gt 0
    } catch {
        return $false
    }
}

function Invoke-DownloadFile {
    param(
        [string[]]$Urls,
        [string]$Destination,
        [string]$Label
    )

    $tempPath = "$Destination.download"
    Remove-Item $tempPath -ErrorAction SilentlyContinue

    foreach ($url in $Urls) {
        $curl = Get-Command curl.exe -ErrorAction SilentlyContinue
        if ($curl) {
            try {
                Write-Host "       curl -> $url" -ForegroundColor Gray
                & $curl.Source -fL --progress-bar --retry 3 --retry-all-errors --connect-timeout 30 --max-time 900 -o $tempPath $url
                if ($LASTEXITCODE -eq 0 -and (Test-NonEmptyFile $tempPath)) {
                    Move-Item -Force $tempPath $Destination
                    return $true
                }
            } catch {}
            Remove-Item $tempPath -ErrorAction SilentlyContinue
        }

        $wc = $null
        try {
            Write-Host "       WebClient -> $url" -ForegroundColor Gray
            $wc = New-Object System.Net.WebClient
            $wc.DownloadFile($url, $tempPath)
            if (Test-NonEmptyFile $tempPath) {
                Move-Item -Force $tempPath $Destination
                return $true
            }
        } catch {
            Write-Warn "$Label download failed with WebClient: $($_.Exception.Message)"
        } finally {
            if ($wc) {
                $wc.Dispose()
            }
        }
        Remove-Item $tempPath -ErrorAction SilentlyContinue

        try {
            Write-Host "       Invoke-WebRequest -> $url" -ForegroundColor Gray
            Invoke-WebRequest -Uri $url -OutFile $tempPath -UseBasicParsing -TimeoutSec 300
            if (Test-NonEmptyFile $tempPath) {
                Move-Item -Force $tempPath $Destination
                return $true
            }
        } catch {
            Write-Warn "$Label download failed with Invoke-WebRequest: $($_.Exception.Message)"
        }
        Remove-Item $tempPath -ErrorAction SilentlyContinue
    }

    return $false
}

function Ensure-BundledAsset {
    param([hashtable]$Asset)

    $stagePath = $Asset.Destination
    $cachePath = Join-Path $ASSET_CACHE_DIR $Asset.RelativePath
    $stageDir = Split-Path -Parent $stagePath
    $cacheDir = Split-Path -Parent $cachePath

    if (-not (Test-Path $stageDir)) {
        New-Item -ItemType Directory -Path $stageDir -Force | Out-Null
    }
    if (-not (Test-Path $cacheDir)) {
        New-Item -ItemType Directory -Path $cacheDir -Force | Out-Null
    }

    Write-Info ("Preparing {0}..." -f $Asset.Label)

    if (Test-NonEmptyFile $stagePath) {
        $assetSizeMb = (Get-Item $stagePath).Length / 1MB
        Write-Ok ("{0} already present in staging ({1:N2} MB)" -f $Asset.Label, $assetSizeMb)
        return
    }

    if (Test-NonEmptyFile $cachePath) {
        Copy-Item -Path $cachePath -Destination $stagePath -Force
        $assetSizeMb = (Get-Item $stagePath).Length / 1MB
        Write-Ok ("Copied cached {0} ({1:N2} MB)" -f $Asset.Label, $assetSizeMb)
        return
    }

    Write-Host "       downloading $($Asset.Label) once for cache..." -ForegroundColor Gray
    if (-not (Invoke-DownloadFile -Urls $Asset.Urls -Destination $cachePath -Label $Asset.Label)) {
        Write-Fail "Could not bundle $($Asset.Label). Build a self-contained installer only from a machine with internet access."
    }

    Copy-Item -Path $cachePath -Destination $stagePath -Force
    $assetSizeMb = (Get-Item $stagePath).Length / 1MB
    Write-Ok ("Bundled {0} ({1:N2} MB)" -f $Asset.Label, $assetSizeMb)
}

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "  Self-Contained Installer Build" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# Validate source
if (-not (Test-Path $SourceDir)) {
    Write-Fail "Source directory not found: $SourceDir"
}

# Create staging area
$STAGE_DIR = Join-Path $env:TEMP "cafeteria-installer-staging"
Write-Info "Creating staging area..."
if (Test-Path $STAGE_DIR) {
    Remove-Item -Recurse -Force $STAGE_DIR
}
New-Item -ItemType Directory -Path $STAGE_DIR -Force | Out-Null

# Copy source to staging
Write-Info "Copying source files..."
$EXCLUDES = @(
    "*.md",
    ".git",
    ".gitignore",
    ".gitattributes",
    "node_modules",
    ".nuxt",
    ".output",
    "dist",
    "project.zip",
    ".pnpm-store",
    ".venv",
    "__pycache__",
    "*.pyc",
    ".env.local",
    ".env.*.local"
)

# Get all items excluding the patterns
$items = Get-ChildItem -Path $SourceDir -Recurse -Force | Where-Object {
    $item = $_
    $relativePath = $item.FullName.Substring($SourceDir.Length).TrimStart('\', '/')
    
    # Check if any part of the path matches exclusions
    $shouldExclude = $false
    foreach ($exclude in $EXCLUDES) {
        if ($relativePath -like "*$exclude*") {
            $shouldExclude = $true
            break
        }
    }
    
    -not $shouldExclude
}

# Copy files maintaining directory structure
foreach ($item in $items) {
    $relativePath = $item.FullName.Substring($SourceDir.Length).TrimStart('\', '/')
    $destPath = Join-Path $STAGE_DIR $relativePath
    
    if ($item.PSIsContainer) {
        if (-not (Test-Path $destPath)) {
            New-Item -ItemType Directory -Path $destPath -Force | Out-Null
        }
    } else {
        $destDir = Split-Path -Parent $destPath
        if (-not (Test-Path $destDir)) {
            New-Item -ItemType Directory -Path $destDir -Force | Out-Null
        }
        Copy-Item -Path $item.FullName -Destination $destPath -Force
    }
}

Write-Ok "Source files copied (excluding .md, git, node_modules)"

# Also copy setup.ps1 to the staging root
$SETUP_SOURCE = Join-Path $SourceDir "setup.ps1"
if (Test-Path $SETUP_SOURCE) {
    Copy-Item -Path $SETUP_SOURCE -Destination (Join-Path $STAGE_DIR "setup.ps1") -Force
    Write-Ok "setup.ps1 copied to staging"
} else {
    Write-Warn "setup.ps1 not found at $SETUP_SOURCE"
}

# Bundle prerequisite installers so the generated Setup.exe can work offline
$ASSET_SPECS = @(
    @{
        Label = "Node.js MSI"
        RelativePath = "node/node-v$NODE_VERSION-x64.msi"
        Destination = Join-Path $STAGE_DIR "installer-assets/node/node-v$NODE_VERSION-x64.msi"
        Urls = @("https://nodejs.org/dist/v$NODE_VERSION/node-v$NODE_VERSION-x64.msi")
    },
    @{
        Label = "pnpm Windows archive"
        RelativePath = "pnpm/pnpm-win32-x64.zip"
        Destination = Join-Path $STAGE_DIR "installer-assets/pnpm/pnpm-win32-x64.zip"
        Urls = @("https://github.com/pnpm/pnpm/releases/download/v$PNPM_VERSION/pnpm-win32-x64.zip")
    },
    @{
        Label = "Python installer"
        RelativePath = "python/python-$PYTHON_VERSION-amd64.exe"
        Destination = Join-Path $STAGE_DIR "installer-assets/python/python-$PYTHON_VERSION-amd64.exe"
        Urls = @("https://www.python.org/ftp/python/$PYTHON_VERSION/python-$PYTHON_VERSION-amd64.exe")
    }
)

Write-Info "Bundling prerequisite installers..."
foreach ($asset in $ASSET_SPECS) {
    Ensure-BundledAsset -Asset $asset
}

# Create ZIP
$ZIP_PATH = Join-Path $InstallerDir "project.zip"
Write-Info "Creating project.zip..."
if (Test-Path $ZIP_PATH) {
    Remove-Item -Force $ZIP_PATH
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($STAGE_DIR, $ZIP_PATH, 
    [System.IO.Compression.CompressionLevel]::Optimal, $false)

$zipSize = (Get-Item $ZIP_PATH).Length / 1MB
Write-Ok ("project.zip created ({0:N2} MB)" -f $zipSize)

# Clean up staging
Remove-Item -Recurse -Force $STAGE_DIR
Write-Ok "Staging area cleaned"

# Create output directory
if (-not (Test-Path $OutputDir)) {
    New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

# Find csc.exe
$CSC = $null
$possiblePaths = @(
    "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe",
    "C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe"
)
foreach ($path in $possiblePaths) {
    if (Test-Path $path) {
        $CSC = $path
        break
    }
}

if (-not $CSC) {
    Write-Fail "C# compiler (csc.exe) not found. Install .NET Framework 4.5+"
}
Write-Ok "Found C# compiler: $CSC"

# Compile
Write-Info "Compiling Setup.exe..."
$EXE_PATH = Join-Path $OutputDir "Setup.exe"

# Resource names must match what's in the C# code
$resourceArgs = @(
    "/resource:`"$ZIP_PATH`",SelfServiceCafeteriaInstaller.project.zip",
    "/resource:`"$(Join-Path $InstallerDir 'smoke-test.ps1')`",SelfServiceCafeteriaInstaller.smoke-test.ps1"
)

$compileArgs = @(
    "/target:winexe",
    "/out:`"$EXE_PATH`"",
    "/win32manifest:`"$(Join-Path $InstallerDir 'app.manifest')`"",
    "/reference:System.IO.Compression.dll",
    "/reference:System.IO.Compression.FileSystem.dll",
    "/optimize",
    "/nologo"
) + $resourceArgs + @(
    "`"$(Join-Path $InstallerDir 'Setup.cs')`""
)

$proc = Start-Process -FilePath $CSC -ArgumentList $compileArgs -Wait -NoNewWindow -PassThru
if ($proc.ExitCode -ne 0) {
    Write-Fail "Compilation failed with exit code $($proc.ExitCode)"
}

$exeSize = (Get-Item $EXE_PATH).Length / 1MB
Write-Ok ("Setup.exe built successfully ({0:N2} MB)" -f $exeSize)
Write-Host ""
Write-Host "==========================================" -ForegroundColor Green
Write-Host "  Build Complete!" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Output: $EXE_PATH" -ForegroundColor Cyan
Write-Host ""
Write-Host "This .exe contains everything needed to install" -ForegroundColor White
Write-Host "the Self-Service Cafeteria system on a new machine." -ForegroundColor White
Write-Host ""
Write-Host "Installation will:" -ForegroundColor Gray
Write-Host "  1. Extract all files to C:\selfservice-cafeteria\" -ForegroundColor Gray
Write-Host "  2. Install bundled Node.js, pnpm, Python prerequisites" -ForegroundColor Gray
Write-Host "  3. Install all npm and pip dependencies" -ForegroundColor Gray
Write-Host "  4. Download face recognition model" -ForegroundColor Gray
Write-Host ""
