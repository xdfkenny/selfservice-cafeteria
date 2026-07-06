#!/usr/bin/env bash
set -euo pipefail

echo "=== Kiosk Pro Development Setup ==="

# Check prerequisites
command -v node >/dev/null 2>&1 || { echo "Node.js is required"; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo "Installing pnpm..."; npm install -g pnpm@9.15.0; }

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 20 ]; then
  echo "Node.js 20+ is required (found: $(node -v))"
  exit 1
fi

echo "Node.js $(node -v) ✓"
echo "pnpm $(pnpm -v) ✓"

# Copy environment if not exists
if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example"
fi

# Install dependencies
echo "Installing dependencies..."
pnpm install

# Build packages
echo "Building packages..."
pnpm build:packages

# Setup database
echo "Setting up database..."
mkdir -p data

echo ""
echo "=== Setup Complete ==="
echo "Run 'pnpm dev' to start development servers"
echo "Run 'pnpm test' to run tests"
