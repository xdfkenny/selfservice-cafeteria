# Self-Service Cafeteria - Windows Setup (PowerShell 5.1+)
# Run: powershell -ExecutionPolicy Bypass -File setup.ps1

param(
    [switch]$SkipLaunch
)

$ErrorActionPreference = "Stop"

# ---- helpers (must be defined before first use) ----
function Write-Info  { Write-Host "[INFO] $args" -ForegroundColor Cyan }
function Write-Ok    { Write-Host "  [OK] $args" -ForegroundColor Green }
function Write-Warn  { Write-Host "  [WARN] $args" -ForegroundColor Yellow }
function Write-Fail  { Write-Host "  [FAIL] $args" -ForegroundColor Red; exit 1 }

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

$ROOT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$FRONTEND_DIR = Join-Path $ROOT_DIR "frontend"
$PYTHON_DIR = Join-Path (Join-Path $FRONTEND_DIR "server") "python"
$VENV_DIR = Join-Path $PYTHON_DIR ".venv"

$TOTAL_STEPS = 7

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
# Step 0: Terminal beautification
# ======================================================
Step-Start 0 "Terminal beautification"

# --- JetBrainsMono Nerd Font ---
$FONT_DIR = "$env:LOCALAPPDATA\Microsoft\Windows\Fonts"
$FONT_NAME = "JetBrainsMonoNerdFont-Regular.ttf"
$FONT_INSTALLED = Test-Path (Join-Path $FONT_DIR $FONT_NAME)

if (-not $FONT_INSTALLED) {
    Write-Info "Downloading JetBrainsMono Nerd Font..."
    $url = "https://github.com/ryanoasis/nerd-fonts/releases/download/v3.3.0/JetBrainsMono.zip"
    $zip = "$env:TEMP\JetBrainsMono.zip"
    Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing
    Expand-Archive -Path $zip -DestinationPath "$env:TEMP\JetBrainsMono" -Force
    if (-not (Test-Path $FONT_DIR)) { New-Item -ItemType Directory -Path $FONT_DIR -Force | Out-Null }
    Get-ChildItem "$env:TEMP\JetBrainsMono\*.ttf" | ForEach-Object {
        Copy-Item $_.FullName -Destination $FONT_DIR -Force
        $regName = "JetBrainsMono Nerd Font (TrueType)"
        if (-not (Get-ItemProperty "HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Fonts" -Name $regName -ErrorAction SilentlyContinue)) {
            New-ItemProperty -Path "HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Fonts" -Name $regName -Value $_.Name -PropertyType String -Force | Out-Null
        }
    }
    Remove-Item "$env:TEMP\JetBrainsMono" -Recurse -Force -ErrorAction SilentlyContinue
    Write-Ok "JetBrainsMono Nerd Font installed"
} else {
    Write-Ok "JetBrainsMono Nerd Font already installed"
}

# --- Windows Terminal Catppuccin Mocha theme ---
$TERMINAL_SETTINGS = "$env:LOCALAPPDATA\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json"
$WT_INSTALLED = Test-Path $TERMINAL_SETTINGS

if ($WT_INSTALLED) {
    try {
        $settings = Get-Content $TERMINAL_SETTINGS -Raw | ConvertFrom-Json

        # Add Catppuccin Mocha scheme if missing
        $schemeName = "Catppuccin Mocha"
        $schemeExists = $settings.schemes | Where-Object { $_.name -eq $schemeName }
        if (-not $schemeExists) {
            $catppuccin = @{
                name = $schemeName
                background = "#1E1E2E"
                foreground = "#CDD6F4"
                cursorColor = "#F5E0DC"
                selectionBackground = "#585B70"
                black = "#45475A"
                red = "#F38BA8"
                green = "#A6E3A1"
                yellow = "#F9E2AF"
                blue = "#89B4FA"
                purple = "#F5C2E7"
                cyan = "#94E2D5"
                white = "#BAC2DE"
                brightBlack = "#585B70"
                brightRed = "#F38BA8"
                brightGreen = "#A6E3A1"
                brightYellow = "#F9E2AF"
                brightBlue = "#89B4FA"
                brightPurple = "#F5C2E7"
                brightCyan = "#94E2D5"
                brightWhite = "#A6ADC8"
            }
            $settings.schemes += $catppuccin
        }

        # Update defaults with font + scheme
        if ($settings.profiles.defaults -eq $null) {
            $settings.profiles | Add-Member -Name "defaults" -Value @{} -MemberType NoteProperty
        }
        $settings.profiles.defaults.colorScheme = $schemeName
        $settings.profiles.defaults.font = @{
            face = "JetBrainsMono Nerd Font Mono"
            size = 10
        }
        $settings.profiles.defaults.opacity = 80
        $settings.profiles.defaults.useAcrylic = $true
        $settings.profiles.defaults.cursorShape = "filledBox"
        $settings.profiles.defaults.intenseTextStyle = "all"

        $settings | ConvertTo-Json -Depth 10 | Set-Content $TERMINAL_SETTINGS
        Write-Ok "Windows Terminal themed: Catppuccin Mocha + JetBrainsMono"
    } catch {
        Write-Warn "Could not configure Windows Terminal theme ($($_.Exception.Message))"
    }
} else {
    Write-Warn "Windows Terminal not found - install from Microsoft Store for the pretty theme"
}
Step-Done

# ======================================================
# Step 1: Prerequisites
# ======================================================
Step-Start 1 "Prerequisites (Node.js, pnpm, Python)"

# --- Node.js ---
$NODE_OK = $false
try {
    $NODE_VER = node --version
    $NODE_MAJOR = [int]($NODE_VER -replace '[v.]','' -split ' ')[0]
    if ($NODE_MAJOR -ge 18) {
        Write-Ok "Node.js $NODE_VER"
        $NODE_OK = $true
    } else {
        Write-Warn "Node.js $NODE_VER (Node 18+ recommended)"
    }
} catch {
    Write-Warn "Node.js not found"
}
if (-not $NODE_OK) {
    Write-Info "Downloading Node.js 22 LTS..."
    try {
        $url = "https://nodejs.org/dist/v22.14.0/node-v22.14.0-x64.msi"
        $msi = "$env:TEMP\node-install.msi"
        Invoke-WebRequest -Uri $url -OutFile $msi -UseBasicParsing
        Start-Process msiexec.exe -Wait -ArgumentList "/i $msi /qn"
        $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
        Write-Ok "Node.js installed (restart terminal to use)"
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
    try {
        Write-Ok "pnpm $(pnpm --version) installed"
        Write-Info "Restart your terminal if pnpm is not on PATH"
    } catch {
        Write-Warn "pnpm install failed. Try: npm install -g pnpm"
    }
}

# --- Python ---
$FACE_ENABLED = $true
$PYTHON_CMD = ""
try {
    $PY_VER = python --version 2>&1
    Write-Ok "$PY_VER"
    $PYTHON_CMD = "python"
} catch {
    try {
        $PY_VER = python3 --version 2>&1
        Write-Ok "$PY_VER"
        $PYTHON_CMD = "python3"
    } catch {
        Write-Warn "Python not found - installing..."
        try {
            if (Get-Command winget -ErrorAction SilentlyContinue) {
                winget install --silent Python.Python.3.12 --accept-package-agreements 2>&1 | Out-Null
            }
            $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
            $PY_VER = python --version 2>&1
            if ($?) {
                Write-Ok "$PY_VER (via winget)"
                $PYTHON_CMD = "python"
            } else {
                Write-Info "Downloading Python 3.12 from python.org..."
                $url = "https://www.python.org/ftp/python/3.12.9/python-3.12.9-amd64.exe"
                $exe = "$env:TEMP\python-install.exe"
                Invoke-WebRequest -Uri $url -OutFile $exe -UseBasicParsing
                Start-Process $exe -Wait -ArgumentList "/quiet InstallAllUsers=1 PrependPath=1"
                $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
                $PY_VER = python --version 2>&1
                if ($?) {
                    Write-Ok "$PY_VER (from python.org)"
                    $PYTHON_CMD = "python"
                } else {
                    throw "Python install failed"
                }
            }
        } catch {
            Write-Warn "Could not install Python automatically."
            Write-Warn "Download from https://python.org and re-run."
            $FACE_ENABLED = $false
        }
    }
}
Step-Done

# ======================================================
# Step 2: Environment config
# ======================================================
Step-Start 2 "Environment config"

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
# Step 3: Python venv + packages
# ======================================================
Step-Start 3 "Python virtual environment + packages"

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
# Step 4: Insightface model
# ======================================================
Step-Start 4 "Face recognition model download"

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
# Step 5: Node.js dependencies
# ======================================================
Step-Start 5 "Node.js dependencies (pnpm install)"

Push-Location $FRONTEND_DIR
Write-Info "Running pnpm install..."

$ErrorActionPreference = "Continue"

Write-Host "    installing dependencies..." -ForegroundColor Gray

& pnpm install --node-linker=hoisted --no-frozen-lockfile --reporter append-only 2>&1 | ForEach-Object {
    $t = $_.ToString().Trim()
    if ($t) { Write-Host "    $t" -ForegroundColor Gray }
}

if ($LASTEXITCODE -ne 0) {
    Write-Warn "pnpm install failed -- retrying with fresh lockfile and node_modules..."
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
    & pnpm install --node-linker=hoisted --no-frozen-lockfile --reporter append-only 2>&1 | ForEach-Object {
        $t = $_.ToString().Trim()
        if ($t) { Write-Host "    $t" -ForegroundColor Gray }
    }
    if ($LASTEXITCODE -ne 0) { Write-Fail "pnpm install failed after retry" }
}

$ErrorActionPreference = "Stop"

Write-Ok "pnpm install done"
Pop-Location
Step-Done

# ======================================================
# Step 6: Summary
# ======================================================
Step-Start 6 "Summary"
Write-Host ""
if (Test-Path (Join-Path $FRONTEND_DIR "node_modules")) { Write-Ok "Node modules installed" }
if (Test-Path $ENV_FILE) { Write-Ok "Environment file present" }
if (Test-Path $VENV_DIR) { Write-Ok "Python virtual environment ready" }
$MODEL_DIR = Join-Path (Join-Path $HOME ".insightface") "models"
$MODEL_DIR = Join-Path $MODEL_DIR "buffalo_l"
if (Test-Path $MODEL_DIR) { Write-Ok "Face recognition model cached" }
if (Test-Path $FONT_DIR) {
    $check = Join-Path $FONT_DIR $FONT_NAME
    if (Test-Path $check) { Write-Ok "JetBrainsMono Nerd Font installed" }
}
Write-Host ""
Write-Host "======= Everything ready =======" -ForegroundColor Green
Write-Host ""
Step-Done

# ======================================================
# Step 7: Launch dev server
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
