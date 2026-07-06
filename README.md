# Self-Service Cafeteria

> **ARCHIVED PROJECT**
>
> This repository has been archived. The codebase became too disorganized and no longer meets the goals originally defined for the project. Consequently, this initiative is concluded as a failed effort and will soon be replaced by **Version 2 (V2)**.
>
> No further maintenance, feature development, or support is planned for this version. The repository is kept online for historical reference only.

Self-Service Cafeteria is a Nuxt 3 kiosk application for cafeteria ordering, face-backed user accounts, admin operations, and optional peer-to-peer product/announcement cache sharing.

The runnable application lives in `frontend/`. Run JavaScript and Nuxt commands from that directory unless a command explicitly says otherwise.

## Features

- Kiosk ordering flow with cart, checkout, order history, and receipt-friendly order numbers.
- Admin screens and APIs for products, users, orders, face records, and network status.
- Local face recognition through a persistent Python worker and the InsightFace `buffalo_l` model.
- File-backed runtime state through `resolveKioskPath()` so packaged builds, tests, and local dev can use different roots.
- Optional P2P cache sharing for products and announcements only; orders, users, balances, and auth remain local/server-authoritative.
- Electron-based kiosk installer/launcher with local runtime supervision and hardware driver readiness checks.

## Repository Layout

- `frontend/` - Nuxt 3, Nitro, Vue 3, Pinia, TypeScript app.
- `frontend/server/` - Nitro API routes, plugins, utilities, Python face worker integration.
- `frontend/server/python/` - Python face service, requirements, and local `.venv` created by setup.
- `shared/types/` and `shared/constants/` - shared aliases imported as `shared/*`.
- `installer/` - Electron installer/launcher package, smoke test, and hardware driver catalog.
- `data/`, `frontend/data/`, and `frontend/server/data/` - mutable runtime data locations; do not treat these as fixtures unless explicitly working on seed/migration tasks.

## Requirements

- Node.js compatible with the project lockfile.
- `pnpm@11.4.0` from `frontend/package.json`.
- Python with support for the face worker dependencies.
- Installer builds use Electron/electron-builder from `installer/` and require a built Nuxt output in `frontend/.output`.

## Quick Setup

From a fresh clone on macOS/Linux:

```sh
./setup.sh
```

On Windows:

```powershell
powershell -ExecutionPolicy Bypass -File setup.ps1
```

The setup scripts create `frontend/.env`, install Node dependencies, create `frontend/server/python/.venv`, warm the InsightFace model, generate `P2P_SHARED_SECRET` when missing, and launch the dev server.

If a corporate proxy or local certificate issue requires insecure downloads, Windows setup supports an explicit opt-in:

```powershell
powershell -ExecutionPolicy Bypass -File setup.ps1 -AllowInsecureDownloads
```

## Development

Start the app:

```sh
cd frontend
pnpm dev
```

Build and run the production server locally:

```sh
cd frontend
pnpm build
pnpm start
```

Run verification:

```sh
cd frontend
pnpm typecheck
pnpm test
pnpm lint
```

Run one server-only test:

```sh
cd frontend
node --experimental-strip-types --experimental-specifier-resolution=node --test tests/<file>.mjs
```

Server-only tests that import TypeScript files may use a `?queryParam` suffix to isolate module state. Preserve that pattern for throttle/security tests.

## Runtime Data

Runtime data is resolved through `resolveKioskPath()`.

- Admin data: `data/admin/*.json`
- Orders: `data/orders.json`
- Face records: `server/data/faces.json`
- P2P cache: `data/p2p-cache/`

`KIOSK_ROOT` points at the app/runtime files. `KIOSK_DATA_ROOT` optionally points mutable data at a writable directory while keeping packaged app files read-only. Avoid hardcoded absolute paths; tests and packaged builds rely on these variables.

## Environment

Important variables:

- `NUXT_PUBLIC_PRODUCT_SERVICE_MODE=local` uses mock products in the client.
- `ANDINO_ACCESS_TOKEN` is required when `/api/products` calls Andino in API mode.
- `NUXT_ADMIN_CREDENTIALS=username:pin` enables admin login.
- `NUXT_ADMIN_SESSION_SECRET` must be at least 16 characters.
- `P2P_ENABLED=true` enables P2P cache sharing.
- `P2P_SHARED_SECRET` or `NUXT_P2P_SECRET` must be at least 16 characters when P2P is enabled.
- `KIOSK_ROOT` overrides the kiosk app root.
- `KIOSK_DATA_ROOT` overrides the writable data root for admin JSON, orders, face records, and P2P cache.
- `KIOSK_PYTHON_EXE` overrides the Python executable used by the face worker.
- `KIOSK_INSIGHTFACE_ROOT` points packaged builds at the bundled InsightFace model cache.
- `VERIFONE_POS_ENABLED=true` and `VERIFONE_POS_DRIVER=transbank-pos` enable the supported server-side Verifone/Transbank card terminal adapter.
- `KIOSK_RECEIPT_PRINTER_ENABLED=true` plus `KIOSK_RECEIPT_PRINTER_NAME` or `KIOSK_RECEIPT_PRINTER_PORT` marks the 80mm ESC/POS receipt printer as configured in the launcher.

Default ports:

- Nitro HTTP: `NITRO_PORT` or `PORT`, default `3000`.
- P2P Socket.IO: `P2P_PORT`, default `3001`.

## Security Notes

- Admin APIs belong under `/api/admin/**`; middleware protects that path except login/logout.
- Checkout recalculates items from server-side products and rolls back face balance debit if order persistence fails.
- New face records require a PIN; PIN, face, and admin flows are throttled server-side.
- P2P shares only products and announcements and uses HMAC-SHA256 over a 30-second time window.
- Never commit runtime state, local `.env` files, face records, or P2P cache contents.

## Installer

The old legacy bootstrapper and Velopack packaging flow have been removed. The installer is now an Electron launcher inspired by the public Echoo launcher architecture, adapted locally for this Nuxt kiosk.

Build the Nuxt output first:

```sh
cd frontend
pnpm build
```

Run the launcher in development:

```sh
cd installer
pnpm install
pnpm dev
```

Build a packaged installer:

```sh
cd installer
pnpm build
pnpm dist
```

The launcher supervises `frontend/scripts/start-production.mjs`, writes default local config to `frontend/config/.env.local` in development or the packaged kiosk resource directory in production, and stores mutable data under Electron `userData/runtime` unless `KIOSK_DATA_ROOT` is set.

Signed release builds use Electron Builder. Tag pushes matching `v*` and manual dispatches run `.github/workflows/electron-builder-release.yml`, which applies the tag/manual version to `installer/package.json`, verifies signing/update secrets, builds the frontend, and publishes a signed draft installer through `pnpm run dist:publish`.

Echoo's public driver packages were used as architecture references only. Their source is marked `UNLICENSED`, so this repository implements its own driver readiness catalog and keeps payment processing inside the server API.

## CI And Release Governance

Pull requests and protected branches should require the `CI / Frontend quality gates` and `CI / Installer quality gates` jobs before merge. The installer job depends on the frontend gate and then builds the same Nuxt output that will be packaged, so a broken kiosk build cannot be shipped by the launcher job.

Recommended repository rules:

1. Protect `main` and `master`; require pull requests, at least one approving review, and current required status checks.
2. Require the GitHub checks `Frontend quality gates` and `Installer quality gates` from `.github/workflows/ci.yml`.
3. If GitLab mirrors are used, require `frontend_quality` and `installer_quality`; the installer job requires a Windows runner tagged `windows`.
4. Restrict release tag creation to maintainers. Signed installer publishing runs only from `v*` tags or manual dispatch.
5. Store release secrets in the CI secret store, not in the repo: `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD`, and the GitHub release token used by Electron Builder.
6. Enable manual approval for release environments when publishing outside a test channel.

Check the GitHub-side prerequisites before a signed release:

```sh
node scripts/check-release-governance.mjs xdfkenny/selfservice-cafeteria
```

This preflight verifies the release workflows exist, required signing secrets are configured, and the default branch requires the frontend and installer quality gates.

## Release Checklist

Before publishing a release:

1. Run `cd frontend && pnpm lint`, then confirm lint made no edits.
2. Run `cd frontend && pnpm typecheck`.
3. Run `cd frontend && pnpm test`.
4. Run `cd frontend && pnpm build`.
5. Run `cd frontend && pnpm audit:build`. CI uses `BUILD_AUDIT_MAX_SERVER_MB=90`; adjust the budget only after reviewing `pnpm analyze:build`.
6. Run `cd frontend && pnpm docs:api`, then confirm `frontend/docs/API.md` is up to date.
7. Run `cd installer && pnpm lint`.
8. Run `cd installer && pnpm typecheck`.
9. Run `cd installer && pnpm test`.
10. Run `cd installer && pnpm build`.
11. For unsigned local packaging, run `cd installer && pnpm dist`.
12. Run `node scripts/check-release-governance.mjs xdfkenny/selfservice-cafeteria`.
13. For signed release packaging, set `ELECTRON_BUILDER_CHANNEL`, `GH_TOKEN` or `GITHUB_TOKEN`, `WIN_CSC_LINK`, and `WIN_CSC_KEY_PASSWORD`, then run `cd installer && pnpm run dist:publish`.
14. Install on a clean or simulated-clean user profile and confirm the launcher starts the kiosk, reports Verifone/printer status, and keeps mutable data under the configured data root.
