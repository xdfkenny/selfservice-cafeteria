#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
project_root="$(cd "${script_dir}/.." && pwd)"
entry="${project_root}/scripts/start-production.mjs"

if [[ ! -f "${entry}" ]]; then
  echo "Production startup script not found: ${entry}" >&2
  exit 1
fi

cd "${project_root}"
exec node "${entry}" "$@"
