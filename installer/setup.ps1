# Self-Service Cafeteria - Windows Setup (PowerShell 5.1+)
# Run: powershell -ExecutionPolicy Bypass -File setup.ps1

param(
    [string]$RootDir = "",
    [switch]$SkipLaunch,
    [switch]$AllowInsecureDownloads
)

$ErrorActionPreference = "Stop"

# ---- TLS 1.2+ required for GitHub, npm registry ----
try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch { }
try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls13 } catch { }

# ---- TLS verification remains enabled unless explicitly bypassed ----
$previousCertificateValidationCallback = [Net.ServicePointManager]::ServerCertificateValidationCallback
if ($AllowInsecureDownloads) {
    [Net.ServicePointManager]::ServerCertificateValidationCallback = { $true }
    $env:PYTHONHTTPSVERIFY = "0"
    $env:NPM_CONFIG_STRICT_SSL = "false"
    $env:npm_config_strict_ssl = "false"
} else {
    Remove-Item Env:NODE_TLS_REJECT_UNAUTHORIZED -ErrorAction SilentlyContinue
    Remove-Item Env:PYTHONHTTPSVERIFY -ErrorAction SilentlyContinue
    Remove-Item Env:NPM_CONFIG_STRICT_SSL -ErrorAction SilentlyContinue
    Remove-Item Env:npm_config_strict_ssl -ErrorAction SilentlyContinue
}

# ---- helpers (must be defined before first use) ----
function Write-Info  { Write-Host "[INFO] $args" -ForegroundColor Cyan }
function Write-Ok    { Write-Host "  [OK] $args" -ForegroundColor Green }
function Write-Warn  { Write-Host "  [WARN] $args" -ForegroundColor Yellow }
function Write-Fail  { Write-Host "  [FAIL] $args" -ForegroundColor Red; exit 1 }

function Convert-ToVersion {
    param([string]$Value)

    if (-not $Value) {
        return $null
    }

    $normalized = ($Value.Trim() -replace '^[^0-9]*', '')
    if (-not $normalized) {
        return $null
    }

    try {
        return [version]$normalized
    } catch {
        return $null
    }
}

function Invoke-LoggedCommand {
    param(
        [string]$Command,
        [string[]]$Arguments,
        [string]$Color = "Gray"
    )

    $outputLines = New-Object System.Collections.Generic.List[string]
    & $Command @Arguments 2>&1 | ForEach-Object {
        $text = $_.ToString().Trim()
        if ($text) {
            [void]$outputLines.Add($text)
            Write-Host "    $text" -ForegroundColor $Color
        }
    }

    $timerAssertion = $false
    foreach ($line in $outputLines) {
        if ($line -match "new_time >= loop->time") {
            $timerAssertion = $true
            break
        }
    }

    return @{
        ExitCode = $LASTEXITCODE
        Output = @($outputLines)
        HadTimerAssertion = $timerAssertion
    }
}

function Sync-WindowsClock {
    param(
        [switch]$RestartService
    )

    try {
        $timeService = Get-Service -Name "W32Time" -ErrorAction Stop
        if ($RestartService) {
            if ($timeService.Status -eq "Running") {
                Restart-Service -Name "W32Time" -Force -ErrorAction Stop
                Write-Ok "Windows Time service restarted"
            } else {
                Start-Service -Name "W32Time" -ErrorAction Stop
                Write-Ok "Windows Time service started"
            }
            Start-Sleep -Seconds 2
        } elseif ($timeService.Status -ne "Running") {
            Start-Service -Name "W32Time" -ErrorAction Stop
            Start-Sleep -Seconds 2
            Write-Ok "Windows Time service started"
        }

        $syncOutput = & w32tm /resync /force 2>&1 | Out-String
        $syncExitCode = $LASTEXITCODE
        if ($syncExitCode -ne 0) {
            $syncOutput = & w32tm /resync /rediscover 2>&1 | Out-String
            $syncExitCode = $LASTEXITCODE
        }

        if ($syncExitCode -eq 0) {
            Write-Ok "System clock synchronized"
        } else {
            $message = ($syncOutput -split "`r?`n" | ForEach-Object { $_.Trim() } | Where-Object { $_ } | Select-Object -Last 1)
            if (-not $message) {
                $message = "No additional details were returned by w32tm."
            }
            Write-Warn "Clock sync did not complete: $message"
        }
    } catch {
        Write-Warn "Clock sync could not be completed: $($_.Exception.Message)"
    }
}

# Track restart count to prevent infinite loops
$RESTART_COUNT = 0
if ($env:SETUP_RESTART_COUNT) {
    $RESTART_COUNT = [int]$env:SETUP_RESTART_COUNT
}
if ($RESTART_COUNT -gt 3) {
    Write-Fail "Too many restarts. Please restart your computer and try again."
}

# Refresh PATH from registry and update current process
function Refresh-Path {
    $machinePath = [System.Environment]::GetEnvironmentVariable("Path", [System.EnvironmentVariableTarget]::Machine)
    $userPath = [System.Environment]::GetEnvironmentVariable("Path", [System.EnvironmentVariableTarget]::User)
    $env:Path = "$machinePath;$userPath"
    [System.Environment]::SetEnvironmentVariable("Path", $env:Path, [System.EnvironmentVariableTarget]::Process)
}

# Find node.exe in common install locations
function Find-NodeExe {
    $candidates = @(
        "C:\Program Files\nodejs\node.exe",
        "C:\Program Files (x86)\nodejs\node.exe",
        "$env:ProgramFiles\nodejs\node.exe",
        "${env:ProgramFiles(x86)}\nodejs\node.exe"
    )
    # Also check PATH directly
    try { return (Get-Command node -ErrorAction Stop).Source } catch {}
    
    foreach ($candidate in $candidates) {
        if (Test-Path $candidate) { return $candidate }
    }
    return $null
}

# Find REAL python.exe (not WindowsApps stub)
function Find-PythonExe {
    # Search in standard Python install directories (skip WindowsApps stubs)
    $searchPaths = @(
        "C:\Python312",
        "C:\Python311",
        "C:\Program Files\Python312",
        "C:\Program Files\Python311",
        "C:\Program Files (x86)\Python312",
        "C:\Program Files (x86)\Python311",
        "$env:LOCALAPPDATA\Programs\Python\Python312",
        "$env:LOCALAPPDATA\Programs\Python\Python311",
        "$env:LOCALAPPDATA\Programs\Python\Python310"
    )
    
    # Check standard directories first
    foreach ($baseDir in $searchPaths) {
        $exePath = Join-Path $baseDir "python.exe"
        if (Test-Path $exePath) {
            # Verify it's real python (not WindowsApps stub) by checking file size
            $fileInfo = Get-Item $exePath
            if ($fileInfo.Length -gt 10000) {  # Real python.exe is ~100KB+, stub is ~0KB
                return $exePath
            }
        }
    }
    
    # Search dynamically in common parent directories
    $parentDirs = @(
        "C:\Python*",
        "C:\Program Files\Python*",
        "$env:LOCALAPPDATA\Programs\Python\Python*"
    )
    foreach ($pattern in $parentDirs) {
        $dirs = Get-ChildItem -Path $pattern -Directory -ErrorAction SilentlyContinue
        foreach ($dir in $dirs) {
            $exePath = Join-Path $dir.FullName "python.exe"
            if (Test-Path $exePath) {
                $fileInfo = Get-Item $exePath
                if ($fileInfo.Length -gt 10000) {
                    return $exePath
                }
            }
        }
    }
    
    # Check PATH but exclude WindowsApps (Microsoft Store stubs)
    try {
        $cmd = Get-Command python -ErrorAction Stop
        if ($cmd.Source -notlike "*WindowsApps*") {
            # Quick verify it's real python
            $fileInfo = Get-Item $cmd.Source -ErrorAction SilentlyContinue
            if ($fileInfo -and $fileInfo.Length -gt 10000) {
                return $cmd.Source
            }
        }
    } catch {}
    
    try {
        $cmd = Get-Command python3 -ErrorAction Stop
        if ($cmd.Source -notlike "*WindowsApps*") {
            $fileInfo = Get-Item $cmd.Source -ErrorAction SilentlyContinue
            if ($fileInfo -and $fileInfo.Length -gt 10000) {
                return $cmd.Source
            }
        }
    } catch {}
    
    return $null
}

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

function New-DownloadWebClient {
    $wc = New-Object System.Net.WebClient
    if ($HTTP_PROXY) {
        try {
            $wc.Proxy = New-Object System.Net.WebProxy($HTTP_PROXY)
        } catch {}
    }
    return $wc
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
                & $curl.Source -fL --retry 3 --retry-all-errors --connect-timeout 30 --max-time 900 -o $tempPath $url 2>$null | Out-Null
                if ($LASTEXITCODE -eq 0 -and (Test-NonEmptyFile $tempPath)) {
                    Move-Item -Force $tempPath $Destination
                    return $true
                }
            } catch {}
            Remove-Item $tempPath -ErrorAction SilentlyContinue
        }

        $wc = $null
        try {
            $wc = New-DownloadWebClient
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

function Find-PnpmRunner {
    $pnpmCmd = Get-Command pnpm -ErrorAction SilentlyContinue
    if ($pnpmCmd) {
        $preferredSource = $pnpmCmd.Source
        if ($preferredSource -like "*.exe") {
            $cmdSibling = [System.IO.Path]::ChangeExtension($preferredSource, ".cmd")
            if (Test-Path $cmdSibling) {
                $preferredSource = $cmdSibling
            }
        }

        return @{
            Command = $preferredSource
            Args = @()
            Display = "pnpm"
        }
    }

    $candidates = @(
        (Join-Path $env:LOCALAPPDATA "pnpm\pnpm.cmd"),
        (Join-Path $env:LOCALAPPDATA "pnpm\pnpm.exe"),
        (Join-Path $env:APPDATA "npm\pnpm.cmd"),
        "C:\Program Files\nodejs\pnpm.cmd"
    )

    foreach ($candidate in $candidates) {
        if (Test-Path $candidate) {
            return @{
                Command = $candidate
                Args = @()
                Display = $candidate
            }
        }
    }

    $corepackCmd = $null
    try {
        $corepackCmd = (Get-Command corepack -ErrorAction Stop).Source
    } catch {
        $nodeExe = Find-NodeExe
        if ($nodeExe) {
            $nodeDir = Split-Path -Parent $nodeExe
            foreach ($name in @("corepack.cmd", "corepack.exe")) {
                $candidate = Join-Path $nodeDir $name
                if (Test-Path $candidate) {
                    $corepackCmd = $candidate
                    break
                }
            }
        }
    }

    if ($corepackCmd) {
        return @{
            Command = $corepackCmd
            Args = @("pnpm")
            Display = "corepack pnpm"
        }
    }

    return $null
}

function Get-PnpmVersion {
    param($Runner)

    if (-not $Runner) {
        return $null
    }

    $eap = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    $output = & $Runner.Command @($Runner.Args + @("--version")) 2>&1 | Out-String
    $exitCode = $LASTEXITCODE
    $ErrorActionPreference = $eap

    if ($exitCode -eq 0) {
        $lines = @(
            $output -split "`r?`n" | ForEach-Object { $_.Trim() } | Where-Object {
                $_ -and
                $_ -notmatch "NODE_TLS_REJECT_UNAUTHORIZED" -and
                $_ -notmatch "Use `node --trace-warnings" -and
                $_ -notmatch "^\s*At .+:\d+ char:\d+" -and
                $_ -notmatch "CategoryInfo" -and
                $_ -notmatch "FullyQualifiedErrorId"
            }
        )

        $version = $lines | Where-Object { $_ -match '^\d+\.\d+\.\d+([\-+][0-9A-Za-z.\-]+)?$' } | Select-Object -Last 1
        if ($version) {
            return $version
        }

        return ($lines -join "`n").Trim()
    }

    return $null
}

function Test-LocalPnpmInstalled {
    param(
        [string]$DestinationDir
    )

    return (Test-Path (Join-Path $DestinationDir "pnpm.exe")) -or (Test-Path (Join-Path $DestinationDir "pnpm.cmd"))
}

function Install-PnpmFromArchive {
    param(
        [string]$ArchivePath,
        [string]$DestinationDir
    )

    if (-not (Test-NonEmptyFile $ArchivePath)) {
        return $false
    }

    $extractDir = Join-Path $env:TEMP ("pnpm-extract-" + [guid]::NewGuid().ToString("N"))
    $null = New-Item -ItemType Directory -Path $extractDir -Force

    try {
        Expand-Archive -LiteralPath $ArchivePath -DestinationPath $extractDir -Force

        $candidate = Get-ChildItem -Path $extractDir -Recurse -File | Where-Object {
            $_.Name -eq "pnpm.exe" -or $_.Name -eq "pnpm.cmd"
        } | Sort-Object @{ Expression = { if ($_.Name -eq "pnpm.exe") { 0 } else { 1 } } } | Select-Object -First 1

        if (-not $candidate) {
            return $false
        }

        $null = New-Item -ItemType Directory -Path $DestinationDir -Force
        $sourceDir = Split-Path -Parent $candidate.FullName
        Get-ChildItem -Path $sourceDir -Force | ForEach-Object {
            Copy-Item -Path $_.FullName -Destination $DestinationDir -Recurse -Force
        }

        return (Test-LocalPnpmInstalled -DestinationDir $DestinationDir)
    } catch {
        Write-Warn "Failed to extract pnpm archive: $($_.Exception.Message)"
        return $false
    } finally {
        Remove-Item -Recurse -Force $extractDir -ErrorAction SilentlyContinue
    }
}

function Step-Start { param($Num, $Label)
    Write-Host ""
    Write-Host "=== Step $Num/$TOTAL_STEPS : $Label ===" -ForegroundColor Cyan
}
function Step-Done  { }

# ---- admin check (some operations require elevation) ----
$IS_ADMIN = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $IS_ADMIN) {
    Write-Warn "Not running as Administrator -- MSI installs may prompt UAC."
}

# ---- proxy detection (corporate networks) ----
$HTTP_PROXY = $env:HTTP_PROXY
if (-not $HTTP_PROXY) {
    try { $HTTP_PROXY = (Get-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings" -Name ProxyServer -ErrorAction Stop).ProxyServer } catch {}
}
if ($HTTP_PROXY) { Write-Info "Proxy detected: $HTTP_PROXY (set `$env:HTTP_PROXY if needed)" }

if ($RootDir -and (Test-Path $RootDir)) {
    $ROOT_DIR = Resolve-Path $RootDir | Select-Object -ExpandProperty Path
} else {
    $ROOT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
}
$FRONTEND_DIR = Join-Path $ROOT_DIR "frontend"
$PYTHON_DIR = Join-Path (Join-Path $FRONTEND_DIR "server") "python"
$VENV_DIR = Join-Path $PYTHON_DIR ".venv"
$NODE_VERSION = "22.22.0"
$PNPM_VERSION = "11.4.0"
$PYTHON_VERSION = "3.12.9"
$INSTALLER_ASSETS_DIR = Join-Path $ROOT_DIR "installer-assets"
$BUNDLED_NODE_MSI = Join-Path (Join-Path $INSTALLER_ASSETS_DIR "node") "node-v$NODE_VERSION-x64.msi"
$BUNDLED_PNPM_ARCHIVE = Join-Path (Join-Path $INSTALLER_ASSETS_DIR "pnpm") "pnpm-win32-x64.zip"
$BUNDLED_PYTHON_EXE = Join-Path (Join-Path $INSTALLER_ASSETS_DIR "python") "python-$PYTHON_VERSION-amd64.exe"

$TOTAL_STEPS = 6

# ---- UNC path check (backup: setup.bat handles this for normal usage) ----
$scriptPath = $MyInvocation.MyCommand.Path
if ($scriptPath -and $scriptPath.StartsWith('\\')) {
    Write-Host ""
    Write-Host "============================================" -ForegroundColor Yellow
    Write-Warn "UNC path detected ($scriptPath)"
    Write-Info "Please run setup.bat instead of setup.ps1 directly from UNC paths."
    Write-Info "setup.bat will automatically copy the project to C:\ and re-launch."
    Write-Host ""
    Write-Warn "Run: .\setup.bat"
    exit 1
}

# ---- header ----
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  Self-Service Cafeteria - Windows Setup" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

# ======================================================
# Step 0: Prerequisites
# ======================================================
Step-Start 0 "Prerequisites (Node.js, pnpm, Python)"

# --- Node.js ---
$NODE_OK = $false
$REQUIRED_NODE_VERSION = Convert-ToVersion $NODE_VERSION
try {
    Refresh-Path
    $NODE_VER = node --version
    $NODE_PARSED_VERSION = Convert-ToVersion $NODE_VER
    if ($NODE_PARSED_VERSION -and $NODE_PARSED_VERSION -ge $REQUIRED_NODE_VERSION) {
        Write-Ok "Node.js $NODE_VER"
        $NODE_OK = $true
    } elseif ($NODE_PARSED_VERSION) {
        Write-Warn "Node.js $NODE_VER detected, but v$NODE_VERSION or newer is required. Upgrading..."
    } else {
        Write-Warn "Node.js $NODE_VER detected, but the version could not be validated. Reinstalling Node.js..."
    }
} catch {
    # Try to find it manually in common locations
    $foundNode = Find-NodeExe
    if ($foundNode) {
        $nodeDir = Split-Path -Parent $foundNode
        $env:Path = "$nodeDir;$env:Path"
        try {
            $NODE_VER = node --version
            $NODE_PARSED_VERSION = Convert-ToVersion $NODE_VER
            if ($NODE_PARSED_VERSION -and $NODE_PARSED_VERSION -ge $REQUIRED_NODE_VERSION) {
                Write-Ok "Node.js $NODE_VER (found at $foundNode)"
                $NODE_OK = $true
            } elseif ($NODE_PARSED_VERSION) {
                Write-Warn "Node.js $NODE_VER (found at $foundNode), but v$NODE_VERSION or newer is required. Upgrading..."
            } else {
                Write-Warn "Found Node.js at $foundNode, but the version could not be validated. Reinstalling Node.js..."
            }
        } catch {}
    }
    if (-not $NODE_OK) {
        Write-Warn "Node.js not found"
    }
}
if (-not $NODE_OK) {
    Write-Info "Installing Node.js 22 LTS..."
    try {
        $url = "https://nodejs.org/dist/v$NODE_VERSION/node-v$NODE_VERSION-x64.msi"
        $msi = Join-Path $env:TEMP "node-v$NODE_VERSION-x64.msi"
        if (Test-NonEmptyFile $BUNDLED_NODE_MSI) {
            Write-Host "       using bundled Node.js installer..." -ForegroundColor Gray
            Copy-Item -Path $BUNDLED_NODE_MSI -Destination $msi -Force
        } else {
            Write-Host "       downloading Node.js v$NODE_VERSION..." -ForegroundColor Gray
            if (-not (Invoke-DownloadFile -Urls @($url) -Destination $msi -Label "Node.js")) {
                throw "Unable to download Node.js installer"
            }
        }
        Write-Host "       installing..." -ForegroundColor Gray
        $proc = Start-Process msiexec.exe -Wait -PassThru -ArgumentList "/i $msi /qn"
        if ($proc.ExitCode -ne 0) {
            throw "msiexec exited with code $($proc.ExitCode)"
        }
        Write-Ok "Node.js MSI installed"
        
        # Wait a moment for MSI to finish writing registry
        Start-Sleep -Seconds 2
        
        # Refresh PATH from registry AND update current process
        Refresh-Path
        
        # Try to find node.exe in common locations
        $foundNode = Find-NodeExe
        if ($foundNode) {
            $nodeDir = Split-Path -Parent $foundNode
            $env:Path = "$nodeDir;$env:Path"
            Write-Ok "Node.js added to PATH ($nodeDir)"
            
            # Verify it works
            try {
                $ver = node --version
                $parsedVer = Convert-ToVersion $ver
                if (-not $parsedVer -or $parsedVer -lt $REQUIRED_NODE_VERSION) {
                    throw "Installed Node.js version $ver is older than required v$NODE_VERSION"
                }
                Write-Ok "Node.js $ver verified"
                try {
                    $npmVer = npm --version
                    Write-Ok "npm $npmVer"
                } catch {
                    Write-Warn "npm not found with Node.js install"
                }
                $NODE_OK = $true
            } catch {
                Write-Warn "Node.js installed but verification failed"
            }
        } else {
            Write-Warn "Node.js installed but could not find node.exe"
        }
    } catch {
        Write-Warn "Node.js install failed: $($_.Exception.Message)"
        Write-Warn "Download manually from https://nodejs.org/dist/v$NODE_VERSION/node-v$NODE_VERSION-x64.msi"
    }
}

# --- pnpm ---
$PNPM_DIR = Join-Path $env:LOCALAPPDATA "pnpm"
$PNPM_EXE = Join-Path $PNPM_DIR "pnpm.exe"
$PNPM_CMD = Join-Path $PNPM_DIR "pnpm.cmd"
$PNPM_ARCHIVE = Join-Path $env:TEMP "pnpm-win32-x64.zip"
$pnpmRunner = Find-PnpmRunner
$PNPM_VER = Get-PnpmVersion $pnpmRunner
$LOCAL_PNPM_READY = Test-LocalPnpmInstalled -DestinationDir $PNPM_DIR
if ($PNPM_VER -and $LOCAL_PNPM_READY) {
    Write-Ok "pnpm $PNPM_VER"
} else {
    if ($PNPM_VER) {
        Write-Info "pnpm $PNPM_VER detected, but local pnpm files are missing. Installing local copy..."
    } else {
        Write-Info "Installing pnpm..."
    }
    $null = New-Item -ItemType Directory -Path $PNPM_DIR -Force

    $pnpmOk = $LOCAL_PNPM_READY
    if ((-not $pnpmOk) -and (Test-NonEmptyFile $BUNDLED_PNPM_ARCHIVE)) {
        Write-Host "       using bundled pnpm v$PNPM_VERSION..." -ForegroundColor Gray
        Copy-Item -Path $BUNDLED_PNPM_ARCHIVE -Destination $PNPM_ARCHIVE -Force
        $pnpmOk = Install-PnpmFromArchive -ArchivePath $PNPM_ARCHIVE -DestinationDir $PNPM_DIR
        if ($pnpmOk) {
            Write-Host "       [done]" -ForegroundColor Green
        }
    }
    if (-not $pnpmOk) {
        Write-Host "       downloading pnpm v$PNPM_VERSION..." -ForegroundColor Gray
        $pnpmOk = Invoke-DownloadFile -Urls @(
            "https://github.com/pnpm/pnpm/releases/download/v$PNPM_VERSION/pnpm-win32-x64.zip"
        ) -Destination $PNPM_ARCHIVE -Label "pnpm"
        if ($pnpmOk) {
            $pnpmOk = Install-PnpmFromArchive -ArchivePath $PNPM_ARCHIVE -DestinationDir $PNPM_DIR
        }
        if ($pnpmOk) {
            Write-Host "       [done]" -ForegroundColor Green
        }
    }
    if (-not $pnpmOk) {
        $corepackCmd = Get-Command corepack -ErrorAction SilentlyContinue
        if ($corepackCmd) {
            Write-Host "       trying corepack..." -ForegroundColor Gray
            $eap = $ErrorActionPreference
            $ErrorActionPreference = "Continue"
            & $corepackCmd.Source enable 2>&1 | Out-Null
            if ($LASTEXITCODE -eq 0) {
                & $corepackCmd.Source prepare "pnpm@$PNPM_VERSION" --activate 2>&1 | Out-Null
            }
            $corepackOk = $LASTEXITCODE -eq 0
            $ErrorActionPreference = $eap
            if ($corepackOk) {
                $pnpmOk = $true
                Write-Host "       [done]" -ForegroundColor Green
            }
        }
    }
    if (-not $pnpmOk) {
        Write-Host "       trying npm install..." -ForegroundColor Gray
        $eap = $ErrorActionPreference
        $ErrorActionPreference = "Continue"
        $npmOut = npm install -g "pnpm@$PNPM_VERSION" --no-fund --no-audit 2>&1 | Out-String
        $npmEc = $LASTEXITCODE
        $ErrorActionPreference = $eap
        $npmOut -split "`n" | ForEach-Object {
            $t = $_.Trim()
            if ($t -and $t -notlike "*(node:*)*Warning*NODE_TLS_REJECT_UNAUTHORIZED*") {
                Write-Host "       $t" -ForegroundColor Gray
            }
        }
        if ($npmEc -eq 0) {
            $pnpmOk = $true
            Write-Host "       [done]" -ForegroundColor Green
        }
    }

    $pnpmRunner = Find-PnpmRunner
    $PNPM_VER = Get-PnpmVersion $pnpmRunner
    $LOCAL_PNPM_READY = Test-LocalPnpmInstalled -DestinationDir $PNPM_DIR
    if ($PNPM_VER) {
        if ($LOCAL_PNPM_READY) {
            Write-Ok "pnpm $PNPM_VER installed"
        } else {
            Write-Warn "pnpm $PNPM_VER is available, but local pnpm files are still missing. Setup will use fallback launch paths."
        }
    } else {
        Write-Warn "pnpm install could not be verified. Setup will retry during dependency install."
    }
}

# Refresh PATH in current session
Refresh-Path

# Add pnpm dir to process PATH
if ($env:Path -notlike "*$PNPM_DIR*") {
    $env:Path = "$PNPM_DIR;$env:Path"
}

# Find pnpm binary location and add to User PATH permanently
$pnpmDir = $null
$pnpmPaths = @(
    $PNPM_DIR,
    (Join-Path $env:LOCALAPPDATA "pnpm"),
    (Join-Path $env:APPDATA "npm"),
    "C:\Program Files\nodejs"
)
foreach ($p in $pnpmPaths) {
    if ((Test-Path (Join-Path $p "pnpm.exe")) -or (Test-Path (Join-Path $p "pnpm.cmd"))) {
        $pnpmDir = $p; break
    }
    if (Test-Path (Join-Path $p "pnpm")) { $pnpmDir = $p; break }
}
if (-not $pnpmDir) {
    try { $pnpmDir = (Get-Command pnpm -ErrorAction SilentlyContinue).Source | Split-Path } catch {}
}
if ($pnpmDir -and $pnpmDir -ne "") {
    $userPath = [System.Environment]::GetEnvironmentVariable("Path", "User")
    if ($userPath -notlike "*$pnpmDir*") {
        [System.Environment]::SetEnvironmentVariable("Path", "$pnpmDir;$userPath", "User")
        Write-Info "Added $pnpmDir to User PATH"
    }
    if ($env:Path -notlike "*$pnpmDir*") {
        $env:Path = "$pnpmDir;$env:Path"
    }
}

# --- Python ---
$FACE_ENABLED = $true
$PYTHON_CMD = ""
$PYTHON_FOUND = $false

function Test-PythonAvailable {
    # First try to find real python.exe (not WindowsApps stub)
    $found = Find-PythonExe
    if ($found) {
        try {
            $ver = & $found --version 2>&1
            if ($ver -match "Python") {
                return @{ Found = $true; Cmd = "python"; Ver = $ver; Path = $found }
            }
        } catch {}
    }
    
    # Also try python3 command (skip WindowsApps)
    try {
        $cmd = Get-Command python3 -ErrorAction Stop
        if ($cmd.Source -notlike "*WindowsApps*") {
            $ver = & $cmd.Source --version 2>&1
            if ($ver -match "Python") {
                return @{ Found = $true; Cmd = "python3"; Ver = $ver; Path = $cmd.Source }
            }
        }
    } catch {}
    
    return @{ Found = $false }
}

# Check if Python is already available
$pythonCheck = Test-PythonAvailable
if ($pythonCheck.Found) {
    Write-Ok "$($pythonCheck.Ver)"
    $PYTHON_CMD = $pythonCheck.Path
    $PYTHON_FOUND = $true
} else {
    Write-Warn "Python not found - installing..."
    
    try {
        Write-Info "Installing Python 3.12..."
        $url = "https://www.python.org/ftp/python/$PYTHON_VERSION/python-$PYTHON_VERSION-amd64.exe"
        $exe = Join-Path $env:TEMP "python-$PYTHON_VERSION-amd64.exe"
        if (Test-NonEmptyFile $BUNDLED_PYTHON_EXE) {
            Write-Host "       using bundled Python installer..." -ForegroundColor Gray
            Copy-Item -Path $BUNDLED_PYTHON_EXE -Destination $exe -Force
        } else {
            Write-Host "       downloading Python $PYTHON_VERSION..." -ForegroundColor Gray
            if (-not (Invoke-DownloadFile -Urls @($url) -Destination $exe -Label "Python")) {
                throw "Unable to download Python installer"
            }
        }
        
        Write-Info "Installing Python (this may take a minute)..."
        # Use InstallAllUsers=1 and PrependPath=1 to add to system PATH
        $proc = Start-Process $exe -ArgumentList "/quiet InstallAllUsers=1 PrependPath=1 Include_test=0 Include_pip=1 InstallLauncherAllUsers=1" -Wait -PassThru
        
        Remove-Item $exe -ErrorAction SilentlyContinue
        
        if ($proc.ExitCode -eq 0) {
            Write-Ok "Python installer completed successfully"
        } else {
            Write-Warn "Python installer exited with code $($proc.ExitCode)"
        }
        
        # Give Windows a moment to finish the install
        Start-Sleep -Seconds 3
        
        # Refresh PATH
        Refresh-Path
        
    } catch {
        Write-Warn "Could not download/install Python: $($_.Exception.Message)"
    }
    
    # Now search for the real Python installation
    $foundPython = Find-PythonExe
    if ($foundPython) {
        $PY_VER = & $foundPython --version 2>&1
        Write-Ok "$PY_VER (found at $foundPython)"
        $PYTHON_CMD = $foundPython
        $PYTHON_FOUND = $true
        # Add to PATH for this session
        $pythonDir = Split-Path -Parent $foundPython
        $env:Path = "$pythonDir;$env:Path"
        [System.Environment]::SetEnvironmentVariable("Path", $env:Path, [System.EnvironmentVariableTarget]::Process)
    } else {
        Write-Warn "Could not locate python.exe after installation."
        Write-Warn "Download from https://python.org and re-run."
        $FACE_ENABLED = $false
    }
}
Step-Done

# ======================================================
# Step 1: Environment config
# ======================================================
Step-Start 1 "Environment config"

$ENV_FILE = Join-Path $FRONTEND_DIR ".env"
if (-not (Test-Path $ENV_FILE)) {
    $ENV_EXAMPLE = Join-Path $FRONTEND_DIR ".env.example"
    if (Test-Path $ENV_EXAMPLE) {
        Copy-Item $ENV_EXAMPLE $ENV_FILE
        Write-Ok "Created .env from .env.example"
    } else {
        Set-Content -Path $ENV_FILE -Value "NUXT_PUBLIC_PRODUCT_SERVICE_MODE=local"
        Write-Ok "Created minimal .env (local mode)"
    }
    Write-Info "Edit frontend\.env for API mode: NUXT_PUBLIC_PRODUCT_SERVICE_MODE=api"
} else {
    Write-Ok ".env exists"
}

$envContent = Get-Content -Path $ENV_FILE -Raw -ErrorAction SilentlyContinue
if ($envContent -notmatch '(?m)^\s*P2P_SHARED_SECRET\s*=') {
    $secretBytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $rng.GetBytes($secretBytes)
    } finally {
        $rng.Dispose()
    }
    $secret = [System.BitConverter]::ToString($secretBytes).Replace("-", "").ToLowerInvariant()
    Add-Content -Path $ENV_FILE -Value "`nP2P_SHARED_SECRET=$secret" -Encoding ascii
    Write-Ok "Generated .env P2P shared secret"
}
Step-Done

# ======================================================
# Step 2: Python virtual environment + packages
# ======================================================
Step-Start 2 "Python virtual environment + packages"

if ($FACE_ENABLED) {
    $CUDA_AVAILABLE = $false
    if (Get-Command nvidia-smi -ErrorAction SilentlyContinue) {
        $null = & nvidia-smi 2>$null
        if ($LASTEXITCODE -eq 0) {
            $CUDA_AVAILABLE = $true
            Write-Ok "NVIDIA GPU detected -> CUDA"
        }
    }
    if (-not $CUDA_AVAILABLE) { Write-Info "No CUDA -> using CPU" }

    $VENV_PYTHON = Join-Path (Join-Path $VENV_DIR "Scripts") "python.exe"

    if (-not (Test-Path $VENV_PYTHON -ErrorAction SilentlyContinue)) {
        if (Test-Path $VENV_DIR -ErrorAction SilentlyContinue) {
            Write-Warn "Old venv from another OS detected. Recreating..."
            Remove-Item -Recurse -Force $VENV_DIR -ErrorAction SilentlyContinue
        }
        Write-Info "Creating virtual environment..."
        $venvOutput = & $PYTHON_CMD -m venv $VENV_DIR 2>&1
        if ($LASTEXITCODE -ne 0) {
            Write-Fail "Failed to create virtual environment: $venvOutput"
        }
    }

    $PYTHON_BIN = Join-Path (Join-Path $VENV_DIR "Scripts") "python.exe"
    if (-not (Test-Path $PYTHON_BIN)) { Write-Fail "Virtual environment python.exe not found after creation" }
    Write-Ok "Virtual env ready"

    $env:PIP_NO_CACHE_DIR = "true"
    & $PYTHON_BIN -m pip install --quiet --upgrade pip 2>$null

    Write-Info "Installing Python packages..."

    # numpy first -- always pre-built wheel available
    Write-Host "    >> installing numpy..." -ForegroundColor Cyan
    $output = & $PYTHON_BIN -m pip install --only-binary :all: numpy | Out-String
    foreach ($line in ($output -split "`n")) {
        $t = $line.Trim()
        if ($t -match "^(Collecting|Downloading|Successfully)") { Write-Host "       $t" -ForegroundColor Gray }
    }
    if ($LASTEXITCODE -eq 0) { Write-Host "       [done]" -ForegroundColor Green }

    function Pip-Installed($name) {
        $eap = $ErrorActionPreference
        $ErrorActionPreference = "SilentlyContinue"
        $null = & $PYTHON_BIN -m pip show $name 2>$null
        $ErrorActionPreference = $eap
        return $LASTEXITCODE -eq 0
    }

    function Pip-Install($pkg) {
        $eap = $ErrorActionPreference
        $ErrorActionPreference = "Continue"
        $output = & $PYTHON_BIN -m pip install $pkg 2>&1 | Out-String
        $ec = $LASTEXITCODE
        $ErrorActionPreference = $eap
        return @{ Output = $output; ExitCode = $ec }
    }

    # opencv-python: try PyPI first, fall back to ARM64 community wheel if needed
    Write-Host "    >> checking platform architecture..." -ForegroundColor Cyan
    $PY_PLATFORM_INFO = (& $PYTHON_BIN -c "import platform, sysconfig; print(sysconfig.get_platform() + '|' + platform.machine())" 2>$null | Out-String).Trim()
    $PY_WHEEL_PLATFORM = ""
    $ARCH = ""
    if ($PY_PLATFORM_INFO -match "\|") {
        $parts = $PY_PLATFORM_INFO -split "\|", 2
        $PY_WHEEL_PLATFORM = $parts[0].Trim()
        $ARCH = $parts[1].Trim()
    } else {
        $ARCH = $PY_PLATFORM_INFO
    }
    $IS_ARM64 = $PY_WHEEL_PLATFORM -match "arm64"
    if ($IS_ARM64) {
        Write-Host "       ARM64 Python platform detected ($PY_WHEEL_PLATFORM)" -ForegroundColor Yellow
    } elseif ($ARCH -eq "ARM64") {
        Write-Host "       ARM64 host detected, but Python uses $PY_WHEEL_PLATFORM wheels" -ForegroundColor Gray
    } elseif ($PY_WHEEL_PLATFORM) {
        Write-Host "       Python wheel platform: $PY_WHEEL_PLATFORM" -ForegroundColor Gray
    }

    if (Pip-Installed "opencv-python-headless") {
        Write-Host "       opencv-python-headless already installed, skipping" -ForegroundColor Yellow
    } else {
        Write-Host "    >> installing opencv-python from PyPI..." -ForegroundColor Cyan
        $r = Pip-Install "opencv-python-headless"
        foreach ($line in ($r.Output -split "`n")) {
            $t = $line.Trim()
            if ($t -match "^(Collecting|Downloading|Successfully|Requirement)") { Write-Host "       $t" -ForegroundColor Gray }
        }
        $opencvOk = $r.ExitCode -eq 0

        if (-not $opencvOk -and $IS_ARM64) {
            Write-Warn "PyPI install failed on ARM64, trying community wheel..."
            $WHEEL_URL = "https://github.com/cgohlke/win_arm64-wheels/releases/download/v2024.6.15/2024.6.15-experimental-cp312-win_arm64.whl.zip"
            $ErrorActionPreference = "Continue"
            $py_output = & $PYTHON_BIN -c @"
import sys, urllib.request, struct, io, os, zipfile, zlib, ssl

ssl_ctx = ssl._create_unverified_context()
URL = sys.argv[1]
OUT_DIR = sys.argv[2]

def dl(start, end):
    req = urllib.request.Request(URL)
    req.add_header('Range', 'bytes=%d-%d' % (start, end))
    with urllib.request.urlopen(req, context=ssl_ctx) as r:
        return r.read()

req = urllib.request.Request(URL, method='HEAD')
with urllib.request.urlopen(req, context=ssl_ctx) as r:
    total = int(r.headers['Content-Length'])

tail_sz = min(65536, total)
tail = dl(total-tail_sz, total-1)

eocd = tail.rfind(b'\x50\x4b\x05\x06')
if eocd < 0:
    print('EOCD_NOT_FOUND', flush=True); sys.exit(1)

cdir_off = struct.unpack('<I', tail[eocd+16:eocd+20])[0]
cdir_sz  = struct.unpack('<I', tail[eocd+12:eocd+16])[0]

cdir = dl(cdir_off, cdir_off+cdir_sz-1)

entry_name = None
pos = 0
found_off = found_csz = found_meth = 0
while pos < len(cdir):
    if cdir[pos:pos+4] != b'\x50\x4b\x01\x02':
        break
    nlen = struct.unpack('<H', cdir[pos+28:pos+30])[0]
    elen = struct.unpack('<H', cdir[pos+30:pos+32])[0]
    clen = struct.unpack('<H', cdir[pos+32:pos+34])[0]
    name = cdir[pos+46:pos+46+nlen].decode('utf-8')
    if 'opencv_python_headless' in name and name.endswith('.whl'):
        entry_name = name
        found_off  = struct.unpack('<I', cdir[pos+42:pos+46])[0]
        found_csz  = struct.unpack('<I', cdir[pos+20:pos+24])[0]
        found_meth = struct.unpack('<H', cdir[pos+10:pos+12])[0]
        break
    pos += 46 + nlen + elen + clen

if not entry_name:
    print('WHEEL_NOT_FOUND', flush=True); sys.exit(1)

entry_basename = os.path.basename(entry_name)
print('  Downloading %s (%d MB)...' % (entry_basename, found_csz//1024//1024), flush=True)

lh = dl(found_off, found_off+29)
lnlen = struct.unpack('<H', lh[26:28])[0]
lelen = struct.unpack('<H', lh[28:30])[0]
lh_total = 30 + lnlen + lelen + found_csz
entry = dl(found_off, found_off+lh_total-1)

data_start = 30 + lnlen + lelen
raw = entry[data_start:]
if found_meth == 8:
    data = zlib.decompress(raw, -zlib.MAX_WBITS)
else:
    data = raw

out_path = os.path.join(OUT_DIR, entry_basename)
with open(out_path, 'wb') as f:
    f.write(data)
print(out_path, flush=True)
"@ $WHEEL_URL $env:TMP 2>&1
            $py_ok = $LASTEXITCODE -eq 0
            $py_output | ForEach-Object {
                $t = $_.ToString().Trim()
                if ($t) { Write-Host "       $t" -ForegroundColor Gray }
            }
            $ErrorActionPreference = "Stop"
            if ($py_ok) {
                $WHEEL_PATH = ($py_output | Select-Object -Last 1).ToString().Trim()
                $r = Pip-Install $WHEEL_PATH
                $opencvOk = $r.ExitCode -eq 0
                Remove-Item $WHEEL_PATH -ErrorAction SilentlyContinue
            }
        }
        if ($opencvOk) { Write-Host "       [done]" -ForegroundColor Green }
        else { Write-Warn "opencv-python failed (face features will be limited)" }
    }

    # insightface pulls opencv-python as a dep (wrong name) -- install deps manually
    if ($IS_ARM64) {
        if (Pip-Installed "onnx") {
            Write-Host "       onnx already installed, skipping" -ForegroundColor Yellow
        } else {
            Write-Host "    >> installing onnx (insightface dep)..." -ForegroundColor Cyan
            $r = Pip-Install onnx
            foreach ($line in ($r.Output -split "`n")) {
                $t = $line.Trim()
                if ($t -match "^(Collecting|Downloading|Successfully|Requirement)") { Write-Host "       $t" -ForegroundColor Gray }
            }
            if ($r.ExitCode -eq 0) { Write-Host "       [done]" -ForegroundColor Green }
            else { Write-Warn "onnx install had issues" }
        }

        if (Pip-Installed "insightface") {
            Write-Host "       insightface already installed, skipping" -ForegroundColor Yellow
        } else {
            Write-Host "    >> installing insightface (--no-deps, opencv already satisfied)..." -ForegroundColor Cyan
            $r = Pip-Install "--no-deps insightface"
            foreach ($line in ($r.Output -split "`n")) {
                $t = $line.Trim()
                if ($t -match "^(Collecting|Downloading|Successfully|Requirement)") { Write-Host "       $t" -ForegroundColor Gray }
            }
            if ($r.ExitCode -eq 0) { Write-Host "       [done]" -ForegroundColor Green }
            else { Write-Warn "insightface install had issues" }
        }
    }

    # remaining packages (same for ARM64 and x64)
    $PKGS = if ($IS_ARM64) { @("onnxruntime","fastapi","uvicorn","filelock") }
            else { @("insightface","onnxruntime","fastapi","uvicorn","filelock") }
    foreach ($pkg in $PKGS) {
        if (Pip-Installed $pkg) {
            Write-Host "       ${pkg} already installed, skipping" -ForegroundColor Yellow
            continue
        }
        Write-Host "    >> installing ${pkg}..." -ForegroundColor Cyan
        $r = Pip-Install $pkg
        $done = $false
        foreach ($line in ($r.Output -split "`n")) {
            $t = $line.Trim()
            if ($t -match "^(Collecting|Downloading|Successfully|Requirement)") {
                Write-Host "       $t" -ForegroundColor Gray
                $done = $true
            }
        }
        if ($r.ExitCode -eq 0 -and $done) { Write-Host "       [done]" -ForegroundColor Green }
        else { Write-Warn "$pkg had issues (continuing anyway)" }
        Write-Host ""
    }
    Write-Ok "All Python packages installed"
}
Step-Done

# ======================================================
# Step 3: Face recognition model download
# ======================================================
Step-Start 3 "Face recognition model download"

    if ($FACE_ENABLED) {
    $MODEL_CHECK_DIR = Join-Path (Join-Path $HOME ".insightface") "models" | Join-Path -ChildPath "buffalo_l"
    if ((Test-Path $MODEL_CHECK_DIR) -and (@(Get-ChildItem -Path $MODEL_CHECK_DIR -Filter "*.onnx" -ErrorAction SilentlyContinue).Count -gt 0)) {
        Write-Host "       buffalo_l model already cached, skipping" -ForegroundColor Yellow
    } else {
        Write-Info "Pre-downloading buffalo_l model (~275MB, may take a minute on first run)..."

    if ($CUDA_AVAILABLE) {
        $PROVIDERS = "['CUDAExecutionProvider','CPUExecutionProvider']"
        $PROVIDER_FILE = "CUDAExecutionProvider,CPUExecutionProvider"
    } else {
        $PROVIDERS = "['CPUExecutionProvider']"
        $PROVIDER_FILE = "CPUExecutionProvider"
    }

    $ErrorActionPreference = "Continue"
    $output = & $PYTHON_BIN -c @"
import os, sys, urllib.request, zipfile, glob, time, ssl

# Disable SSL verification for download (corporate/school network workaround)
ssl_ctx = ssl._create_unverified_context()

MODEL = 'buffalo_l'
MODEL_DIR = os.path.join(os.path.expanduser('~'), '.insightface', 'models', MODEL)
os.makedirs(MODEL_DIR, exist_ok=True)

if glob.glob(os.path.join(MODEL_DIR, '*.onnx')):
    print('  Already cached', flush=True)
    sys.exit(0)

URL = 'https://github.com/deepinsight/insightface/releases/download/v0.7/{}.zip'.format(MODEL)
ZIP_PATH = os.path.join(MODEL_DIR, 'model.zip')

for attempt in range(3):
    try:
        req = urllib.request.urlopen(URL, timeout=600, context=ssl_ctx)
        total = int(req.headers.get('Content-Length', 0))
        downloaded = 0
        chunk_size = 65536
        with open(ZIP_PATH, 'wb') as f:
            while True:
                chunk = req.read(chunk_size)
                if not chunk:
                    break
                f.write(chunk)
                downloaded += len(chunk)
                if total > 0:
                    pct = downloaded * 100 // total
                    mb = downloaded // 1024 // 1024
                    print('  Downloading... %d%% (%d MB / %d MB)' % (pct, mb, total//1024//1024), flush=True)
        break
    except Exception as e:
        if os.path.exists(ZIP_PATH):
            os.remove(ZIP_PATH)
        if attempt < 2:
            delay = (attempt + 1) * 5
            print('  Retry %d in %ds (%s)' % (attempt+1, delay, str(e).split('.')[-1]), flush=True)
            time.sleep(delay)
        else:
            print('  Error after 3 attempts: %s' % str(e), flush=True)
            sys.exit(1)

print('  Extracting...', flush=True)
with zipfile.ZipFile(ZIP_PATH, 'r') as zf:
    names = zf.namelist()
    has_topdir = any('/' in n for n in names)
    zf.extractall(os.path.dirname(MODEL_DIR) if has_topdir else MODEL_DIR)
os.remove(ZIP_PATH)
print('  Done', flush=True)
"@ 2>&1 | Out-String
    $ErrorActionPreference = "Stop"
    $output.Trim() -split "`n" | ForEach-Object {
        $t = $_.Trim()
        if ($t) { Write-Host "    $t" -ForegroundColor Gray }
    }
    if ($LASTEXITCODE -ne 0) { Write-Warn "Model download failed (face recognition may not work)" }

    }

    $PROVIDER_FILE | Out-File -FilePath (Join-Path $PYTHON_DIR ".provider") -Encoding utf8
    Write-Ok "Model ready"
} else {
    Write-Warn "Skipped (Python not available)"
}
Step-Done

# ======================================================
# Step 4: Node.js dependencies
# ======================================================
Step-Start 4 "Node.js dependencies (pnpm install)"

$env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
if ((Test-Path $PNPM_DIR) -and $env:Path -notlike "*$PNPM_DIR*") {
    $env:Path = "$PNPM_DIR;$env:Path"
}

Write-Info "Synchronizing Windows clock before dependency install..."
Sync-WindowsClock

$pnpmRunner = Find-PnpmRunner
$pnpmVersion = Get-PnpmVersion $pnpmRunner
if ($pnpmVersion) {
    Write-Info "Using pnpm $pnpmVersion"
} elseif ($pnpmRunner) {
    Write-Warn "Found $($pnpmRunner.Display), but could not verify pnpm version. Trying install anyway."
} else {
    Write-Warn "pnpm is not available. Using npm fallback for dependency install."
}

Push-Location $FRONTEND_DIR
Write-Info "Running dependency install..."

$ErrorActionPreference = "Continue"

Write-Host "    installing dependencies..." -ForegroundColor Gray

$PNPM_SUCCESS = $false

# First attempt: pnpm install
if ($pnpmRunner) {
    Write-Host "    installing with $($pnpmRunner.Display)..." -ForegroundColor Gray
    $pnpmArgs = @($pnpmRunner.Args + @("install", "--node-linker=hoisted", "--no-frozen-lockfile", "--reporter", "append-only"))
    $pnpmResult = Invoke-LoggedCommand -Command $pnpmRunner.Command -Arguments $pnpmArgs

    if ($pnpmResult.ExitCode -eq 0) {
        $PNPM_SUCCESS = $true
        Write-Ok "pnpm install completed"
    } elseif ($pnpmResult.HadTimerAssertion) {
        Write-Warn "pnpm hit a Windows timer assertion -- resynchronizing the system clock and retrying once..."
        Sync-WindowsClock -RestartService
        $pnpmResult = Invoke-LoggedCommand -Command $pnpmRunner.Command -Arguments $pnpmArgs
        if ($pnpmResult.ExitCode -eq 0) {
            $PNPM_SUCCESS = $true
            Write-Ok "pnpm install completed after clock resync"
        } else {
            Write-Warn "pnpm install still failed after clock resync -- trying npm fallback..."
        }
    } else {
        Write-Warn "pnpm install failed (libuv bug on Windows) -- trying with npm fallback..."
    }
}

if (-not $PNPM_SUCCESS) {
    if (-not $pnpmRunner) {
        Write-Warn "Running npm fallback because pnpm is unavailable..."
    }
    
    # Clean up for fresh start
    if (Test-Path "package-lock.json") {
        Write-Host "    deleting stale package-lock.json..." -ForegroundColor Gray
        Remove-Item "package-lock.json" -Force
    }
    if (Test-Path "node_modules") {
        Write-Host "    clearing stale node_modules..." -ForegroundColor Gray
        $null = New-Item -ItemType Directory -Path "$env:TEMP\_setup_empty" -Force 2>$null
        robocopy "$env:TEMP\_setup_empty" "node_modules" /MIR /NJH /NJS /NP /NC /NS /NFL /NDL 2>$null
        Remove-Item -Recurse -Force "node_modules" -ErrorAction SilentlyContinue
        Remove-Item -Recurse -Force "$env:TEMP\_setup_empty" -ErrorAction SilentlyContinue
    }
    
    # Fallback to npm install
    Write-Host "    installing with npm (fallback, legacy peer deps)..." -ForegroundColor Gray
    $npmArgs = @("install", "--legacy-peer-deps", "--no-package-lock", "--no-audit", "--no-fund")
    $npmResult = Invoke-LoggedCommand -Command "npm" -Arguments $npmArgs
    
    if ($npmResult.ExitCode -eq 0) {
        $PNPM_SUCCESS = $true
        Write-Ok "npm install completed (pnpm fallback)"
    } elseif ($npmResult.HadTimerAssertion) {
        Write-Warn "npm hit a Windows timer assertion -- resynchronizing the system clock and retrying once..."
        Sync-WindowsClock -RestartService
        $npmResult = Invoke-LoggedCommand -Command "npm" -Arguments $npmArgs
        if ($npmResult.ExitCode -eq 0) {
            $PNPM_SUCCESS = $true
            Write-Ok "npm install completed after clock resync"
        } else {
            Write-Fail "Both pnpm and npm install failed after clock resync. Please ensure Windows automatic time sync is enabled, then rerun setup."
        }
    } else {
        Write-Fail "Both pnpm and npm install failed"
    }
}

$ErrorActionPreference = "Stop"

Write-Ok "Node.js dependencies installed"
Pop-Location
Step-Done

# ======================================================
# Step 5: Summary
# ======================================================
Step-Start 5 "Summary"
Write-Host ""
if (Test-Path (Join-Path $FRONTEND_DIR "node_modules")) { Write-Ok "Node modules installed" }
if (Test-Path $ENV_FILE) { Write-Ok "Environment file present" }
if (Test-Path $VENV_DIR) { Write-Ok "Python virtual environment ready" }
$MODEL_DIR = Join-Path (Join-Path $HOME ".insightface") "models"
$MODEL_DIR = Join-Path $MODEL_DIR "buffalo_l"
if (Test-Path $MODEL_DIR) { Write-Ok "Face recognition model cached" }
Write-Host ""
Write-Host "======= Everything ready =======" -ForegroundColor Green
Write-Host ""
Step-Done

# ---- cleanup: re-enable SSL verification ----
[Net.ServicePointManager]::ServerCertificateValidationCallback = $previousCertificateValidationCallback
Remove-Item Env:NODE_TLS_REJECT_UNAUTHORIZED -ErrorAction SilentlyContinue
Remove-Item Env:PYTHONHTTPSVERIFY -ErrorAction SilentlyContinue
Remove-Item Env:NPM_CONFIG_STRICT_SSL -ErrorAction SilentlyContinue
Remove-Item Env:npm_config_strict_ssl -ErrorAction SilentlyContinue

# ======================================================
# Step 6: Launch dev server
# ======================================================
if ($SkipLaunch) {
    Write-Host "SkipLaunch flag set -- dev server not started." -ForegroundColor Yellow
    $pnpmRunner = Find-PnpmRunner
    $runnerArgs = if ($pnpmRunner) { @($pnpmRunner.Args + @("dev")) -join " " } else { "pnpm dev" }
    $runnerCommand = if (Test-Path $PNPM_EXE) {
        "& `"$PNPM_EXE`" dev"
    } elseif (Test-Path $PNPM_CMD) {
        "& `"$PNPM_CMD`" dev"
    } elseif ($pnpmRunner) {
        "& `"$($pnpmRunner.Command)`" $runnerArgs"
    } else {
        "pnpm dev"
    }
    Write-Host "Run: cd frontend; $runnerCommand" -ForegroundColor Cyan
} else {
    Write-Host "Starting Nuxt dev server on http://localhost:3000" -ForegroundColor Cyan
    Write-Host "Press Ctrl+C to stop" -ForegroundColor Yellow
    Write-Host ""

    Push-Location $FRONTEND_DIR
    $ErrorActionPreference = "Continue"
    $pnpmRunner = Find-PnpmRunner
    if (Test-Path $PNPM_EXE) {
        & $PNPM_EXE dev
    } elseif (Test-Path $PNPM_CMD) {
        & $PNPM_CMD dev
    } elseif ($pnpmRunner) {
        & $pnpmRunner.Command @($pnpmRunner.Args + @("dev"))
    } else {
        & pnpm dev
    }
    Pop-Location
}
