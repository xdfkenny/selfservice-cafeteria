# Self-Service Cafeteria

Self-Service Cafeteria is a Nuxt 3 kiosk application for cafeteria ordering, face-backed user accounts, admin operations, and optional peer-to-peer product/announcement cache sharing.

The runnable application lives in `frontend/`. Run JavaScript and Nuxt commands from that directory unless a command explicitly says otherwise.

## Features

- Kiosk ordering flow with cart, checkout, order history, and receipt-friendly order numbers.
- Admin screens and APIs for products, users, orders, face records, and network status.
- Local face recognition through a persistent Python worker and the InsightFace `buffalo_l` model.
- File-backed runtime state through `resolveKioskPath()` so packaged builds, tests, and local dev can use different roots.
- Optional P2P cache sharing for products and announcements only; orders, users, balances, and auth remain local/server-authoritative.
- Windows bundled app packaging through a private Node runtime, bundled Python runtime, and Velopack.

## Repository Layout

- `frontend/` - Nuxt 3, Nitro, Vue 3, Pinia, TypeScript app.
- `frontend/server/` - Nitro API routes, plugins, utilities, Python face worker integration.
- `frontend/server/python/` - Python face service, requirements, and local `.venv` created by setup.
- `shared/types/` and `shared/constants/` - shared aliases imported as `shared/*`.
- `deploy/windows/` - bundled app, launcher, smoke test, and Velopack packaging scripts.
- `installer/` - installer-oriented setup and smoke-test helpers.
- `data/`, `frontend/data/`, and `frontend/server/data/` - mutable runtime data locations; do not treat these as fixtures unless explicitly working on seed/migration tasks.

## Requirements

- Node.js compatible with the project lockfile.
- `pnpm@11.4.0` from `frontend/package.json`.
- Python with support for the face worker dependencies.
- Windows packaging additionally needs a warmed InsightFace `buffalo_l` model and the external `vpk` CLI for full Velopack packaging.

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

Runtime data is resolved through `resolveKioskPath()` and can be moved with `KIOSK_ROOT`.

- Admin data: `data/admin/*.json`
- Orders: `data/orders.json`
- Face records: `server/data/faces.json`
- P2P cache: `data/p2p-cache/`

Avoid hardcoded absolute paths. Tests and packaged builds rely on `KIOSK_ROOT` and relative runtime resolution.

## Environment

Important variables:

- `NUXT_PUBLIC_PRODUCT_SERVICE_MODE=local` uses mock products in the client.
- `ANDINO_ACCESS_TOKEN` is required when `/api/products` calls Andino in API mode.
- `NUXT_ADMIN_CREDENTIALS=username:pin` enables admin login.
- `NUXT_ADMIN_SESSION_SECRET` must be at least 16 characters.
- `P2P_ENABLED=true` enables P2P cache sharing.
- `P2P_SHARED_SECRET` or `NUXT_P2P_SECRET` must be at least 16 characters when P2P is enabled.
- `KIOSK_ROOT` overrides runtime state location.
- `KIOSK_PYTHON_EXE` overrides the Python executable used by the face worker.
- `KIOSK_INSIGHTFACE_ROOT` points packaged builds at the bundled InsightFace model cache.

Default ports:

- Nitro HTTP: `NITRO_PORT` or `PORT`, default `3000`.
- P2P Socket.IO: `P2P_PORT`, default `3001`.

## Security Notes

- Admin APIs belong under `/api/admin/**`; middleware protects that path except login/logout.
- Checkout recalculates items from server-side products and rolls back face balance debit if order persistence fails.
- New face records require a PIN; PIN, face, and admin flows are throttled server-side.
- P2P shares only products and announcements and uses HMAC-SHA256 over a 30-second time window.
- Never commit runtime state, local `.env` files, face records, or P2P cache contents.

## Windows Packaging

Build the Nuxt output first when the app changed:

```powershell
cd frontend
pnpm build
```

Assemble the bundled Windows app:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows\build-bundled-app.ps1
```

Package with Velopack:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows\velopack\pack-velopack.ps1
```

Useful flags:

- `-SkipBuild` on `build-bundled-app.ps1` reuses existing `frontend/.output`.
- `-SkipSmokeTest` skips the bundled app smoke test.
- `-SkipBundleBuild` on `pack-velopack.ps1` packages the existing `dist/windows-app/app` directory.
- `-SkipPackaging` on `pack-velopack.ps1` validates the bundle without invoking `vpk`.

Current alpha packaging profile:

- Bundles the private Node runtime and package-manager tools.
- Bundles the Python runtime and face model.
- Bundles the Python `.venv` for reliable face startup.
- Excludes app `node_modules`; first launch runs `pnpm install --frozen-lockfile` through `scripts/first-run-install.mjs` and skips Python dependency work when the bundled `.venv` is current.
- Excludes runtime `.env.local`, mutable data, source maps, and generated caches from the package.

## Release Checklist

Before publishing a release:

1. Run `cd frontend && pnpm test`.
2. Run `cd frontend && pnpm typecheck`.
3. Run `cd frontend && pnpm build`.
4. Assemble and package the Windows app.
5. Install the generated setup executable on a clean or simulated-clean user profile.
6. Confirm first launch installs `node_modules`, skips Python dependency work when the bundled `.venv` is current, and starts the server.

The alpha installer tested during release prep is generated under `dist/velopack-python-venv-pnpm-install/`.
