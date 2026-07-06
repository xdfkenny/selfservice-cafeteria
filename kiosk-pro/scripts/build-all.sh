#!/usr/bin/env bash
set -euo pipefail

echo "=== Building All Kiosk Pro Packages ==="

pnpm install --frozen-lockfile
pnpm turbo run build --filter=./packages/*
pnpm turbo run build --filter=./apps/*

echo "=== Build Complete ==="
