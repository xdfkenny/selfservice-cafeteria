# Build script to create self-contained installer
# This script bundles the entire package folder into the .exe

param(
    [string]$SourceDir = "D:\selfservice-cafeteria",
    [string]$InstallerDir = "D:\selfservice-cafeteria\installer",
    [string]$OutputDir = "D:\selfservice-cafeteria\dist"
)

$ErrorActionPreference = "Stop"

function Write-Info { param($msg) Write-Host "[INFO] $msg" -ForegroundColor Cyan }
function Write-Ok { param($msg) Write-Host "  [OK] $msg" -ForegroundColor Green }
function Write-Warn { param($msg) Write-Host "  [WARN] $msg" -ForegroundColor Yellow }
function Write-Fail { param($msg) Write-Host "  [FAIL] $msg" -ForegroundColor Red; exit 1 }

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
$SETUP_SOURCE = Join-Path (Split-Path -Parent $SourceDir) "setup.ps1"
if (Test-Path $SETUP_SOURCE) {
    Copy-Item -Path $SETUP_SOURCE -Destination (Join-Path $STAGE_DIR "setup.ps1") -Force
    Write-Ok "setup.ps1 copied to staging"
} else {
    Write-Warn "setup.ps1 not found at $SETUP_SOURCE"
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
Write-Host "  2. Install Node.js, pnpm, Python" -ForegroundColor Gray
Write-Host "  3. Install all npm and pip dependencies" -ForegroundColor Gray
Write-Host "  4. Download face recognition model" -ForegroundColor Gray
Write-Host ""
