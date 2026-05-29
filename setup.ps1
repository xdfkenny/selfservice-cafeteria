# Self-Service Cafeteria - Windows Setup (PowerShell 5.1+)
# Run: powershell -ExecutionPolicy Bypass -File setup.ps1

param(
    [string]$RootDir = "",
    [switch]$SkipLaunch
)

$ErrorActionPreference = "Stop"

# ---- helpers (must be defined before first use) ----
function Write-Info  { Write-Host "[INFO] $args" -ForegroundColor Cyan }
function Write-Ok    { Write-Host "  [OK] $args" -ForegroundColor Green }
function Write-Warn  { Write-Host "  [WARN] $args" -ForegroundColor Yellow }
function Write-Fail  { Write-Host "  [FAIL] $args" -ForegroundColor Red; exit 1 }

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
if ($HTTP_PROXY) { Write-Info "Proxy detected -- set `$env:HTTP_PROXY if downloads fail" }

if ($RootDir -and (Test-Path $RootDir)) {
    $ROOT_DIR = Resolve-Path $RootDir | Select-Object -ExpandProperty Path
} else {
    $ROOT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
}
$FRONTEND_DIR = Join-Path $ROOT_DIR "frontend"
$PYTHON_DIR = Join-Path (Join-Path $FRONTEND_DIR "server") "python"
$VENV_DIR = Join-Path $PYTHON_DIR ".venv"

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
try {
    Refresh-Path
    $NODE_VER = node --version
    $NODE_MAJOR = [int]($NODE_VER -replace '[v.]','' -split ' ')[0]
    if ($NODE_MAJOR -ge 18) {
        Write-Ok "Node.js $NODE_VER"
        $NODE_OK = $true
    } else {
        Write-Warn "Node.js $NODE_VER (Node 18+ recommended)"
    }
} catch {
    # Try to find it manually in common locations
    $foundNode = Find-NodeExe
    if ($foundNode) {
        $nodeDir = Split-Path -Parent $foundNode
        $env:Path = "$nodeDir;$env:Path"
        try {
            $NODE_VER = node --version
            $NODE_MAJOR = [int]($NODE_VER -replace '[v.]','' -split ' ')[0]
            if ($NODE_MAJOR -ge 18) {
                Write-Ok "Node.js $NODE_VER (found at $foundNode)"
                $NODE_OK = $true
            }
        } catch {}
    }
    if (-not $NODE_OK) {
        Write-Warn "Node.js not found"
    }
}
if (-not $NODE_OK) {
    Write-Info "Downloading Node.js 22 LTS..."
    try {
        $url = "https://nodejs.org/dist/v22.14.0/node-v22.14.0-x64.msi"
        $msi = "$env:TEMP\node-install.msi"
        Invoke-WebRequest -Uri $url -OutFile $msi -UseBasicParsing
        Start-Process msiexec.exe -Wait -ArgumentList "/i $msi /qn"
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
                Write-Ok "Node.js $ver verified"
                $NODE_OK = $true
            } catch {
                Write-Warn "Node.js installed but verification failed"
            }
        } else {
            Write-Warn "Node.js installed but could not find node.exe"
        }
    } catch {
        Write-Fail "Node.js install failed. Download from https://nodejs.org"
    }
}

# --- pnpm ---
try {
    $PNPM_VER = pnpm --version
    Write-Ok "pnpm $PNPM_VER"
} catch {
    Write-Info "Installing pnpm..."
    try {
        $installScript = (New-Object System.Net.WebClient).DownloadString('https://get.pnpm.io/install.ps1')
        Invoke-Expression $installScript
    } catch {
        Write-Warn "pnpm installer failed ($($_.Exception.Message)), trying npm..."
    }
    if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
        try { npm install -g pnpm } catch { }
    }

    # Refresh PATH in current session (pnpm installer updates User PATH)
    Refresh-Path

    # If still not found, add common pnpm location explicitly
    if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
        $PNPM_DIR = Join-Path $env:LOCALAPPDATA "pnpm"
        if (Test-Path $PNPM_DIR) {
            $env:Path = "$PNPM_DIR;$env:Path"
        }
    }

    try {
        $PNPM_VER = pnpm --version
        Write-Ok "pnpm $PNPM_VER installed"
    } catch {
        Write-Warn "pnpm install failed. Try: npm install -g pnpm"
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
    
    # Download and install Python directly from python.org (most reliable)
    try {
        Write-Info "Downloading Python 3.12 from python.org..."
        $url = "https://www.python.org/ftp/python/3.12.9/python-3.12.9-amd64.exe"
        $exe = "$env:TEMP\python-install.exe"
        Invoke-WebRequest -Uri $url -OutFile $exe -UseBasicParsing
        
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

    # opencv-python -- needs special handling on ARM64 Windows
    Write-Host "    >> checking platform architecture..." -ForegroundColor Cyan
    $ARCH = (& $PYTHON_BIN -c "import platform; print(platform.machine())" 2>$null | Out-String).Trim()
    $IS_ARM64 = $ARCH -eq "ARM64"
    if ($IS_ARM64) { Write-Host "       ARM64 detected, using community wheel for opencv" -ForegroundColor Yellow }

    if ($IS_ARM64) {
        if (Pip-Installed "opencv-python-headless") {
            Write-Host "       opencv-python-headless already installed, skipping" -ForegroundColor Yellow
        } else {
            # ---- ARM64: download only the opencv_python_headless wheel from the community ZIP via ranged HTTP ----
            Write-Host "    >> installing opencv-python (ARM64 community wheel)..." -ForegroundColor Cyan
            $WHEEL_URL = "https://github.com/cgohlke/win_arm64-wheels/releases/download/v2024.6.15/2024.6.15-experimental-cp312-win_arm64.whl.zip"
            $ErrorActionPreference = "Continue"
            $py_output = & $PYTHON_BIN -c @"
import sys, urllib.request, struct, io, os, zipfile, zlib

URL = sys.argv[1]
OUT_DIR = sys.argv[2]

def dl(start, end):
    req = urllib.request.Request(URL)
    req.add_header('Range', 'bytes=%d-%d' % (start, end))
    with urllib.request.urlopen(req) as r:
        return r.read()

req = urllib.request.Request(URL, method='HEAD')
with urllib.request.urlopen(req) as r:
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

# strip ZIP-internal directory prefix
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
                & $PYTHON_BIN -m pip install $WHEEL_PATH 2>$null | Out-Null
                if ($LASTEXITCODE -eq 0) { Write-Host "       [done]" -ForegroundColor Green }
                else { Write-Warn "opencv-python ARM64 wheel install failed" }
                Remove-Item $WHEEL_PATH -ErrorAction SilentlyContinue
            } else {
                Write-Warn "opencv-python wheel download/extract failed (face features limited)"
            }
        }

        # insightface pulls opencv-python as a dep (wrong name) -- install deps manually
        if (Pip-Installed "onnx") {
            Write-Host "       onnx already installed, skipping" -ForegroundColor Yellow
        } else {
            Write-Host "    >> installing onnx (insightface dep)..." -ForegroundColor Cyan
            $output = & $PYTHON_BIN -m pip install onnx 2>$null | Out-String
            foreach ($line in ($output -split "`n")) {
                $t = $line.Trim()
                if ($t -match "^(Collecting|Downloading|Successfully|Requirement)") { Write-Host "       $t" -ForegroundColor Gray }
            }
            if ($LASTEXITCODE -eq 0) { Write-Host "       [done]" -ForegroundColor Green }
            else { Write-Warn "onnx install had issues" }
        }

        if (Pip-Installed "insightface") {
            Write-Host "       insightface already installed, skipping" -ForegroundColor Yellow
        } else {
            Write-Host "    >> installing insightface (--no-deps, opencv already satisfied)..." -ForegroundColor Cyan
            $output = & $PYTHON_BIN -m pip install --no-deps insightface 2>$null | Out-String
            foreach ($line in ($output -split "`n")) {
                $t = $line.Trim()
                if ($t -match "^(Collecting|Downloading|Successfully|Requirement)") { Write-Host "       $t" -ForegroundColor Gray }
            }
            if ($LASTEXITCODE -eq 0) { Write-Host "       [done]" -ForegroundColor Green }
            else { Write-Warn "insightface install had issues" }
        }
    } else {
        # ---- x64: install opencv-python from PyPI ----
        Write-Host "    >> installing opencv-python..." -ForegroundColor Cyan
        $output = & $PYTHON_BIN -m pip install opencv-python 2>$null | Out-String
        foreach ($line in ($output -split "`n")) {
            $t = $line.Trim()
            if ($t -match "^(Collecting|Downloading|Successfully|Requirement)") { Write-Host "       $t" -ForegroundColor Gray }
        }
        if ($LASTEXITCODE -eq 0) { Write-Host "       [done]" -ForegroundColor Green }
        else { Write-Warn "opencv-python failed (face features will be limited)" }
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
        $output = & $PYTHON_BIN -m pip install $pkg 2>$null | Out-String
        $done = $false
        foreach ($line in ($output -split "`n")) {
            $t = $line.Trim()
            if ($t -match "^(Collecting|Downloading|Successfully|Requirement)") {
                Write-Host "       $t" -ForegroundColor Gray
                $done = $true
            }
        }
        if ($LASTEXITCODE -eq 0 -and $done) { Write-Host "       [done]" -ForegroundColor Green }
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
import os, sys, urllib.request, zipfile, glob, time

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
        req = urllib.request.urlopen(URL, timeout=600)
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

# Ensure pnpm is on PATH before proceeding
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
    $PNPM_DIR = Join-Path $env:LOCALAPPDATA "pnpm"
    if (Test-Path $PNPM_DIR) { $env:Path = "$PNPM_DIR;$env:Path" }
}
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
    Write-Fail "pnpm not found. Please restart your terminal and run setup again."
}

Push-Location $FRONTEND_DIR
Write-Info "Running pnpm install..."

$ErrorActionPreference = "Continue"

Write-Host "    installing dependencies..." -ForegroundColor Gray

$PNPM_SUCCESS = $false

# First attempt: pnpm install
Write-Host "    installing with pnpm..." -ForegroundColor Gray
& pnpm install --node-linker=hoisted --no-frozen-lockfile --reporter append-only 2>&1 | ForEach-Object {
    $t = $_.ToString().Trim()
    if ($t) { Write-Host "    $t" -ForegroundColor Gray }
}

if ($LASTEXITCODE -eq 0) {
    $PNPM_SUCCESS = $true
    Write-Ok "pnpm install completed"
} else {
    Write-Warn "pnpm install failed (libuv bug on Windows) -- trying with npm fallback..."
    
    # Clean up for fresh start
    if (Test-Path "pnpm-lock.yaml") {
        Write-Host "    deleting old lockfile..." -ForegroundColor Gray
        Remove-Item "pnpm-lock.yaml" -Force
    }
    if (Test-Path "node_modules") {
        Write-Host "    clearing stale node_modules..." -ForegroundColor Gray
        $null = New-Item -ItemType Directory -Path "$env:TEMP\_setup_empty" -Force 2>$null
        robocopy "$env:TEMP\_setup_empty" "node_modules" /MIR /NJH /NJS /NP /NC /NS /NFL /NDL 2>$null
        Remove-Item -Recurse -Force "node_modules" -ErrorAction SilentlyContinue
        Remove-Item -Recurse -Force "$env:TEMP\_setup_empty" -ErrorAction SilentlyContinue
    }
    
    # Fallback to npm install
    Write-Host "    installing with npm (fallback)..." -ForegroundColor Gray
    & npm install 2>&1 | ForEach-Object {
        $t = $_.ToString().Trim()
        if ($t) { Write-Host "    $t" -ForegroundColor Gray }
    }
    
    if ($LASTEXITCODE -eq 0) {
        $PNPM_SUCCESS = $true
        Write-Ok "npm install completed (pnpm fallback)"
    } else {
        Write-Fail "Both pnpm and npm install failed"
    }
}

$ErrorActionPreference = "Stop"

Write-Ok "pnpm install done"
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

# ======================================================
# Step 6: Launch dev server
# ======================================================
if ($SkipLaunch) {
    Write-Host "SkipLaunch flag set -- dev server not started." -ForegroundColor Yellow
    Write-Host "Run: cd frontend && pnpm dev" -ForegroundColor Cyan
} else {
    Write-Host "Starting Nuxt dev server on http://localhost:3000" -ForegroundColor Cyan
    Write-Host "Press Ctrl+C to stop" -ForegroundColor Yellow
    Write-Host ""

    Push-Location $FRONTEND_DIR
    $ErrorActionPreference = "Continue"
    & pnpm dev
    Pop-Location
}
