#!/usr/bin/env bash
set -euo pipefail

# Usage: ./scripts/release.sh <major|minor|patch>
VERSION_TYPE=${1:-patch}

echo "=== Kiosk Pro Release ==="

# Ensure clean working directory
if [ -n "$(git status --porcelain)" ]; then
  echo "Working directory is not clean. Commit or stash changes first."
  exit 1
fi

# Bump version
pnpm version "$VERSION_TYPE" --git-tag-version false
NEW_VERSION=$(node -p "require('./package.json').version")

echo "Releasing version $NEW_VERSION"

# Update all workspace packages
for pkg in packages/*/package.json; do
  node -e "
    const pkg = require('./$pkg');
    pkg.version = '$NEW_VERSION';
    require('fs').writeFileSync('./$pkg', JSON.stringify(pkg, null, 2) + '\n');
  "
done

# Commit and tag
git add -A
git commit -m "chore: release v$NEW_VERSION"
git tag -a "v$NEW_VERSION" -m "Kiosk Pro v$NEW_VERSION"

echo "=== Release v$NEW_VERSION Ready ==="
echo "Run 'git push && git push --tags' to trigger release workflow"
