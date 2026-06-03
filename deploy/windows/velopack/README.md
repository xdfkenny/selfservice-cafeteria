# Velopack Packaging

This directory wraps the verified bundled app output with Velopack packaging metadata.
The packaged payload intentionally excludes `node_modules`; the bundled launcher installs production Node dependencies on first run from `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, and `.npmrc`.

## Files

- `metadata.json`: canonical app identity, version, and bundle paths
- `release-notes.md`: default release notes for the next package
- `pack-velopack.ps1`: build the bundled app and then call `vpk pack`

## Prerequisite

Velopack's `vpk` CLI is not vendored in this repository. The official docs describe it as a .NET tool, so packaging requires a machine with the .NET SDK plus `vpk` installed.

Typical setup:

```powershell
dotnet tool install -g vpk
```

## Usage

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows\velopack\pack-velopack.ps1
```

To only assemble the bundle and launcher without running Velopack:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows\velopack\pack-velopack.ps1 -SkipPackaging
```

## First Run Dependencies

- `deploy/windows/build-bundled-app.ps1` copies dependency manifests and `scripts/first-run-install.mjs`, but removes any generated `node_modules` and `.bootstrap` before packaging.
- `scripts/first-run-install.mjs` uses the bundled Node runtime with bundled Corepack/pnpm when available, falls back to a portable pnpm installed by bundled npm, and runs `pnpm install --prod --frozen-lockfile`.
- The installer records a SHA-256 hash of the dependency manifests in `.bootstrap/node-deps-state.json`; updates only reinstall dependencies when that hash changes or `node_modules` is missing.
