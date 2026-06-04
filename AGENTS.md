# Repository Instructions

## Project Shape
- Main runnable app is `frontend/` (Nuxt 3, Nitro node-server, Vue 3, Pinia, TypeScript); run JS commands there, not at repo root.
- Use `pnpm@11.4.0` with `frontend/pnpm-lock.yaml`; root `package-lock.json` is effectively empty.
- Shared types (`shared/types/`) and constants (`shared/constants/`) are imported as `shared/*` via `nuxt.config.ts` and `tsconfig.json` aliases.
- Runtime state is file-backed through `resolveKioskPath()`: admin data in `data/admin/*.json`, orders in `data/orders.json`, face records in `server/data/faces.json`, and P2P cache in `data/p2p-cache/`.
- `KIOSK_ROOT` overrides runtime path resolution; tests and packaged builds rely on it, so avoid hardcoded absolute project paths.
- Nuxt components use `pathPrefix: false`, so `components/catalog/ProductCard.vue` registers as `<ProductCard>` not `<CatalogProductCard>`.

## Commands
- Setup from repo root: `./setup.sh` or `powershell -ExecutionPolicy Bypass -File setup.ps1`; both create `frontend/.env`, install pnpm/Python face deps, warm the model, then launch `pnpm dev`.
- Day-to-day dev: `cd frontend && pnpm dev`.
- Build/start: `cd frontend && pnpm build` before `pnpm start` or `pnpm start:production`.
- Production startup: `scripts/start-production.mjs` loads `.env.local`, `.env`, `config/.env.local`, then `config/.env`; earlier values and existing process env win.
- Verify from `frontend/`: `pnpm typecheck`, `pnpm test`, and `pnpm lint`; lint runs `eslint ... --fix`, so it can edit files.
- Single test: `cd frontend && node --experimental-strip-types --experimental-specifier-resolution=node --test tests/<file>.mjs`. Test files follow the pattern `tests/*.test*.mjs`.
- Server-only tests import `.ts` files with a `?queryParam` suffix (e.g., `adminSecurityThrottle.ts?adminSecurityThrottleTests`); preserve this pattern when writing new throttle/security tests.
- Integration tests start Nuxt dev servers on fixed local ports such as `3911` and `3912` through `tests/helpers/serverHarness.mjs`; avoid duplicate parallel runs.

## Environment
- `frontend/.env.example` defaults the UI to `NUXT_PUBLIC_PRODUCT_SERVICE_MODE=local`; in this mode the client uses mock products from `useProductService.ts`.
- Server `/api/products` always calls Andino via `getAndinoProducts`; API mode needs `ANDINO_ACCESS_TOKEN` or it returns a server error.
- Admin APIs need `NUXT_ADMIN_CREDENTIALS=username:pin` and `NUXT_ADMIN_SESSION_SECRET` with at least 16 chars; tests inject `admin:1234`.
- Dev P2P is enabled by default unless `P2P_ENABLED=false`; production defaults to disabled. To enable P2P, set `P2P_ENABLED=true` and `P2P_SHARED_SECRET` (>= 16 chars).
- Default ports are Nitro HTTP `NITRO_PORT`/`PORT` 3000 and P2P Socket.IO `P2P_PORT` 3001.

## P2P Invariants
- P2P shares only products and announcements. Orders, users, transactions, balances, and auth state remain local/server-authoritative.
- Keep cache payloads in `unstorage` fs-lite, not in memory; only peer state is in-memory. Entries are `P2PCacheEntry<T>` with `data`, `versionHash`, `fetchedAt`, and `ttl`.
- On cache miss, preserve the current sequence: jitter `200-2000ms`, recheck disk, broadcast `cache:need`, wait `1500ms`, pull from peer if `cache:ready`, otherwise fetch origin, store, broadcast `cache:ready`.
- P2P auth is HMAC-SHA256 over the 30-second time window. HTTP uses `X-P2P-Token`; Socket.IO uses handshake auth; accept current and previous windows only.
- Do not overwrite fresher local cache with peer data. Check `versionHash` and `fetchedAt`, and keep donor endpoints behind the semaphore max of 3.

## Security And Data
- Admin middleware protects `/api/admin/**` except login/logout; new admin endpoints should remain under that path unless intentionally public.
- Checkout must recalculate cart items from server products, debit face balances through `applyFaceRecordBalanceDelta`, and roll back debit if order persistence fails.
- Face enrollment requires a PIN for new records; PINs are hashed and face/PIN/admin flows have server-side throttles.
- Treat JSON under `frontend/data/` and `frontend/server/data/` as mutable runtime state, not fixtures, unless the task is explicitly about seeding or migration.

## Face Worker
- Face recognition is a persistent Python subprocess in `server/utils/facePython.ts`; it uses `KIOSK_PYTHON_EXE`, then `server/python/.venv`, then system Python.
- First face worker/model startup can take up to 120 seconds and needs the `buffalo_l` InsightFace model from setup.

## Windows Packaging
- Bundled app build: `powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows\build-bundled-app.ps1`; it requires setup to have created `frontend/server/python/.venv` and warmed `%USERPROFILE%\.insightface\models\buffalo_l`.
- Velopack bundle excludes `node_modules`; first launch runs `scripts/first-run-install.mjs` with bundled Node/Corepack/pnpm and reinstalls only when dependency manifests change.
- The bundled launcher never falls back to `pnpm dev` or global runtimes; it runs bundled Node against `scripts/start-production.mjs`.
- Velopack package: `powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows\velopack\pack-velopack.ps1`; `-SkipPackaging` only assembles the bundle, while full packaging needs the external `vpk` CLI.
