#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
FRONTEND_DIR="$ROOT_DIR/frontend"
PYTHON_DIR="$FRONTEND_DIR/server/python"
VENV_DIR="$PYTHON_DIR/.venv"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

info() { echo -e "${CYAN}[INFO]${NC} $1"; }
ok()   { echo -e "  ${GREEN}[OK]${NC} $1"; }
warn() { echo -e "  ${YELLOW}[WARN]${NC} $1"; }
fail() { echo -e "  ${RED}[FAIL]${NC} $1"; exit 1; }

generate_secret() {
  if command -v openssl &>/dev/null; then
    openssl rand -hex 32
  else
    LC_ALL=C tr -dc 'a-f0-9' < /dev/urandom | head -c 64
  fi
}

echo -e "${CYAN}============================================${NC}"
echo -e "${CYAN}  Self-Service Cafeteria — Setup${NC}"
echo -e "${CYAN}============================================${NC}"
echo ""

# ------------------------------------------------------------------
# 1. Prerequisites
# ------------------------------------------------------------------
echo -e "${CYAN}=== 1. Prerequisites ===${NC}"

NODE_OK=false
if command -v node &>/dev/null; then
  NODE_VER=$(node --version | sed 's/v//')
  NODE_MAJOR=$(echo "$NODE_VER" | cut -d. -f1)
  if [ "$NODE_MAJOR" -ge 18 ] 2>/dev/null; then
    ok "Node.js $NODE_VER"
    NODE_OK=true
  else
    warn "Node.js $NODE_VER (Node 18+ recommended, 22 preferred)"
  fi
else
  warn "Node.js not found"
fi
if [ "$NODE_OK" = false ]; then
  echo "  Install from https://nodejs.org (LTS 22.x recommended)"
fi

if command -v pnpm &>/dev/null; then
  ok "pnpm $(pnpm --version)"
else
  info "Installing pnpm..."

  case "$(uname -s)" in
    Darwin)
      if ! command -v brew &>/dev/null; then
        info "Installing Homebrew first..."
        /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
      fi
      brew install pnpm
      ;;
    Linux)
      # Official install script — works on all distros
      curl -fsSL https://get.pnpm.io/install.sh | sh -
      # Add to PATH for this session (install script appends to ~/.bashrc)
      export PNPM_HOME="$HOME/.local/share/pnpm"
      export PATH="$PNPM_HOME/bin:$PATH"
      # Also try via npm as fallback
      if ! command -v pnpm &>/dev/null && command -v npm &>/dev/null; then
        npm install -g pnpm
      fi
      ;;
    *)
      curl -fsSL https://get.pnpm.io/install.sh | sh -
      ;;
  esac

  if command -v pnpm &>/dev/null; then
    ok "pnpm $(pnpm --version) installed"
  else
    fail "pnpm installation failed. Try manually: https://pnpm.io/installation"
  fi
fi

FACE_ENABLED=true
PYTHON_CMD=""
if command -v python3 &>/dev/null; then
  PYTHON_CMD="python3"
  ok "$(python3 --version)"
elif command -v python &>/dev/null && python --version 2>&1 | grep -q "Python 3"; then
  PYTHON_CMD="python"
  ok "$(python --version)"
else
  info "Installing Python 3..."
  case "$(uname -s)" in
    Darwin)
      if ! command -v brew &>/dev/null; then
        info "Installing Homebrew first..."
        /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
      fi
      brew install python@3.12
      PYTHON_CMD="python3"
      ;;
    Linux)
      if command -v apt-get &>/dev/null; then
        sudo apt-get update -qq
        sudo apt-get install -y -qq python3 python3-venv python3-pip
      elif command -v dnf &>/dev/null; then
        sudo dnf install -y python3 python3-pip
      elif command -v yum &>/dev/null; then
        sudo yum install -y python3 python3-pip
      elif command -v pacman &>/dev/null; then
        sudo pacman -S --noconfirm python python-pip
      elif command -v zypper &>/dev/null; then
        sudo zypper install -y python3 python3-pip
      else
        warn "Unrecognized package manager. Install Python 3 manually."
        FACE_ENABLED=false
      fi
      if command -v python3 &>/dev/null; then
        PYTHON_CMD="python3"
        ok "$(python3 --version)"
      fi
      ;;
    *)
      warn "Unknown OS. Install Python 3 manually from https://python.org"
      FACE_ENABLED=false
      ;;
  esac
  if [ -z "$PYTHON_CMD" ]; then
    warn "Python install failed — face recognition DISABLED"
    FACE_ENABLED=false
  fi
fi

# ------------------------------------------------------------------
# 2. Environment file
# ------------------------------------------------------------------
echo ""
echo -e "${CYAN}=== 2. Environment config ===${NC}"

if [ ! -f "$FRONTEND_DIR/.env" ]; then
  if [ -f "$FRONTEND_DIR/.env.example" ]; then
    cp "$FRONTEND_DIR/.env.example" "$FRONTEND_DIR/.env"
    ok "Created frontend/.env from .env.example"
  else
    cat > "$FRONTEND_DIR/.env" <<-EOF
NUXT_PUBLIC_PRODUCT_SERVICE_MODE=local
EOF
    ok "Created minimal frontend/.env (local mode)"
  fi
  echo ""
  info "Edit frontend/.env if you need API mode:"
  info "  NUXT_PUBLIC_PRODUCT_SERVICE_MODE=api"
  info "  ANDINO_ACCESS_TOKEN=<get from team>"
else
  ok "frontend/.env exists"
fi

if ! grep -Eq '^P2P_SHARED_SECRET=' "$FRONTEND_DIR/.env"; then
  printf '\nP2P_SHARED_SECRET=%s\n' "$(generate_secret)" >> "$FRONTEND_DIR/.env"
  ok "Generated frontend/.env P2P shared secret"
fi

# ------------------------------------------------------------------
# 3. Python setup
# ------------------------------------------------------------------
echo ""
echo -e "${CYAN}=== 3. Python (face recognition) ===${NC}"

if [ "$FACE_ENABLED" = true ]; then
  # CUDA check
  CUDA_AVAILABLE=false
  if command -v nvidia-smi &>/dev/null; then
    CUDA_AVAILABLE=true
    ok "NVIDIA GPU detected → CUDA acceleration"
  elif [ -d /usr/local/cuda ] || [ -d /opt/cuda ]; then
    CUDA_AVAILABLE=true
    ok "CUDA toolkit detected"
  else
    info "No CUDA found → using CPU (works on any machine)"
  fi

  if [ ! -d "$VENV_DIR" ]; then
    info "Creating virtual environment..."
    $PYTHON_CMD -m venv "$VENV_DIR"
  fi
  ok "Virtual env: $VENV_DIR"

  "$VENV_DIR/bin/pip" install --quiet --upgrade pip 2>/dev/null
  info "Installing Python packages..."
  "$VENV_DIR/bin/pip" install --quiet -r "$PYTHON_DIR/requirements.txt" 2>&1 | tail -1 || \
    "$VENV_DIR/bin/pip" install --quiet opencv-python numpy insightface onnxruntime fastapi uvicorn filelock 2>&1 | tail -1
  ok "Python packages installed"

  # Pre-download insightface model
  echo ""
  info "Pre-downloading insightface model (required for face enrollment)..."

  if [ "$CUDA_AVAILABLE" = true ]; then
    PROVIDERS="['CUDAExecutionProvider','CPUExecutionProvider']"
    PROVIDER_FILE="CUDAExecutionProvider,CPUExecutionProvider"
  else
    PROVIDERS="['CPUExecutionProvider']"
    PROVIDER_FILE="CPUExecutionProvider"
  fi

  "$VENV_DIR/bin/python" -W ignore -c "
import warnings, os
os.environ['ORT_LOGGING_LEVEL'] = '3'
os.environ['ORT_LOG_SEVERITY_LEVEL'] = '3'
warnings.filterwarnings('ignore')
import time
from insightface.app import FaceAnalysis
print('  Downloading buffalo_l model (∼340MB, may take a few minutes)...')
t0 = time.time()
app = FaceAnalysis(name='buffalo_l', providers=$PROVIDERS)
app.prepare(ctx_id=0, det_size=(640, 640))
print(f'  Model ready in {time.time()-t0:.1f}s')
print(f'  Cached at: ~/.insightface/models/buffalo_l/')
" 2>&1
  ok "Insightface model ready"

  # Save provider config
  echo "$PROVIDER_FILE" > "$PYTHON_DIR/.provider"
  ok "Provider config saved ($PROVIDER_FILE)"
else
  warn "Skipping Python — face enrollment & recognition disabled"
fi

# ------------------------------------------------------------------
# 4. Node dependencies
# ------------------------------------------------------------------
echo ""
echo -e "${CYAN}=== 4. Node.js dependencies ===${NC}"

cd "$FRONTEND_DIR"
pnpm install 2>&1 | tail -3
ok "pnpm install done"

pnpm approve-builds @parcel/watcher esbuild sharp unrs-resolver vue-demi 2>/dev/null || true
ok "Build scripts approved"

# ------------------------------------------------------------------
# 5. macOS file descriptor limit
# ------------------------------------------------------------------
if [[ "$OSTYPE" == "darwin"* ]]; then
  echo ""
  echo -e "${CYAN}=== 5. File watcher limit (macOS) ===${NC}"
  LIMIT=$(ulimit -n 2>/dev/null || echo 256)
  if [ "$LIMIT" -lt 65536 ] 2>/dev/null; then
    ulimit -n 65536 2>/dev/null && ok "Raised to 65536" || warn "Run: ulimit -n 65536"
  else
    ok "Limit: $LIMIT"
  fi
fi

# ------------------------------------------------------------------
# 6. Summary
# ------------------------------------------------------------------
echo ""
echo -e "${CYAN}=== 6. Summary ===${NC}"
echo ""
if [ -d "$FRONTEND_DIR/node_modules" ]; then ok "Node modules"; fi
if [ -f "$FRONTEND_DIR/.env" ]; then ok "Env file"; fi
if [ -f "$VENV_DIR/bin/python" ]; then ok "Python venv"; fi
if [ -d "$HOME/.insightface/models/buffalo_l" ]; then ok "Face model cached"; fi
echo ""
echo -e "${GREEN}======= Everything ready =======${NC}"
echo ""

# ------------------------------------------------------------------
# 7. Launch dev server
# ------------------------------------------------------------------
echo -e "${CYAN}Starting Nuxt dev server on http://localhost:3000${NC}"
echo -e "${YELLOW}Press Ctrl+C to stop${NC}"
echo ""

cd "$FRONTEND_DIR"
exec pnpm dev
