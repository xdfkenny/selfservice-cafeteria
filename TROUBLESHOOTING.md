# Field Troubleshooting Guide

This guide is for technicians supporting installed kiosks and local field tests. The runnable app is in `frontend/`; run Node and Nuxt commands from that directory unless a command says otherwise.

## Quick Triage

1. Confirm the kiosk process is running and listening on the expected HTTP port.
   - Default: `NITRO_PORT` or `PORT`, usually `3000`.
   - Browser check: `http://127.0.0.1:3000/`.
2. Check configuration before changing hardware.
   - Production startup loads `.env.local`, `.env`, `config/.env.local`, then `config/.env`.
   - Existing process environment values win over file values.
3. Check writable runtime data roots.
   - `KIOSK_ROOT` should point to app/runtime files.
   - `KIOSK_DATA_ROOT` should point to a writable data location for orders, face records, admin JSON, and P2P cache.
4. Capture logs before restarting.
   - Save terminal output, launcher logs, and recent kiosk logs with timestamps.
   - For dev blanks or startup loops, inspect `frontend/.nuxt-dev.log` when present.

## Environment Validation

Required or commonly used values:

- `NUXT_ADMIN_CREDENTIALS=username:pin`
- `NUXT_ADMIN_SESSION_SECRET` with at least 16 characters
- `NUXT_PUBLIC_PRODUCT_SERVICE_MODE=local` for local/mock product UI
- `ANDINO_ACCESS_TOKEN` when server product API mode must call Andino
- `P2P_ENABLED=true` and `P2P_SHARED_SECRET` or `NUXT_P2P_SECRET` with at least 16 characters when P2P is intentionally enabled
- `KIOSK_PYTHON_EXE` when using a non-default Python executable
- `KIOSK_INSIGHTFACE_ROOT` when packaged builds use a bundled model cache
- `KIOSK_RECEIPT_PRINTER_ENABLED=true` plus printer name, port, or output path
- `VERIFONE_POS_ENABLED=true` plus the expected Verifone/Transbank driver settings

After changing environment values, restart the kiosk process. Do not edit runtime JSON files while the kiosk is running unless instructed by engineering.

## Health Checks

Useful checks:

```powershell
cd frontend
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm audit:build
pnpm docs:api
```

For one focused server test:

```powershell
cd frontend
node --experimental-strip-types --experimental-specifier-resolution=node --test tests/<file>.mjs
```

For runtime checks:

- Open `/api/products` to confirm product service behavior.
- Open `/health` or `/api/health` to confirm face worker status, P2P peer counts, last order timestamp, and receipt-printer readiness.
- Open admin pages through the normal login flow before testing protected admin APIs.
- Verify that new orders appear in the configured `data/orders.json`.
- Verify face records under the configured `server/data/faces.json`.

## Build And Release Checks

Use the build audit before installer releases:

```powershell
cd frontend
pnpm build
pnpm audit:build
pnpm docs:api
```

Use Electron Builder for packaging:

```powershell
cd installer
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm dist
```

Signed release publishing requires `ELECTRON_BUILDER_CHANNEL`, `GH_TOKEN` or `GITHUB_TOKEN`, `WIN_CSC_LINK`, and `WIN_CSC_KEY_PASSWORD`. Verify those values before publishing:

```powershell
cd installer
node scripts/verify-release-env.mjs
```

## Face Model Warmup

Expected behavior:

- The first InsightFace `buffalo_l` model startup can take up to 120 seconds.
- The face worker is a persistent Python subprocess managed by `server/utils/facePython.ts`.
- The worker uses `KIOSK_PYTHON_EXE`, then `server/python/.venv`, then system Python.

If face enrollment or recognition is slow:

1. Wait at least two minutes on the first run after setup, reinstall, or model cache relocation.
2. Confirm Python dependencies were installed by setup.
3. Confirm the model cache exists where the runtime expects it.
4. Check logs for `[FaceWorker] Script not found`, process exits, heartbeat timeouts, queue full errors, or max restart attempts.
5. Restart the kiosk once after dependency repair, then retest with one known-good face image.

If no descriptor can be created, use a clear frontal image with one visible face and retry after cooldown. New face records require a 4-6 digit PIN.

## P2P Sync

P2P shares only products and announcements. Orders, users, balances, transactions, and auth state are not shared between kiosks.

Expected settings:

- `P2P_ENABLED=true`
- `P2P_SHARED_SECRET` or `NUXT_P2P_SECRET` with at least 16 characters
- Nitro HTTP port reachable between peers
- P2P Socket.IO port reachable between peers, default `3001`
- Same product source expectations across the peer group

Troubleshooting steps:

1. Confirm all peers use the same shared secret.
2. Confirm the local firewall allows the HTTP and P2P ports.
3. Check logs for `cache:need`, `cache:ready`, peer pull failures, HMAC/auth failures, or startup warnings.
4. Inspect the configured `data/p2p-cache/` directory for product cache entries.
5. If one kiosk has fresher data, let peers request it instead of manually copying cache files.
6. If P2P was not intentionally enabled, set `P2P_ENABLED=false` to avoid startup confusion.

Do not use P2P status as proof that orders or balances synchronized. They are intentionally local/server-authoritative.

## Receipt Printer Jams

For an ESC/POS receipt printer:

1. Stop active printing from the launcher or kiosk process.
2. Open the printer, clear paper scraps, and confirm the roll feeds from the correct side.
3. Close the cover firmly and use the printer feed button.
4. Confirm Windows sees the expected printer name or serial/USB port.
5. Confirm kiosk environment values:
   - `KIOSK_RECEIPT_PRINTER_ENABLED=true`
   - `KIOSK_RECEIPT_PRINTER_NAME` for Windows printer driver mode, or
   - `KIOSK_RECEIPT_PRINTER_PORT` for serial/USB adapter mode
6. Print a short test receipt before resuming full checkout traffic.

If the same receipt prints repeatedly, stop the kiosk process before clearing the queue. Record the order number and printer logs before deleting pending jobs.

## Payment Terminal

Card terminal handling stays server-side. Raw card data must not be entered into the kiosk UI or Electron renderer logs.

For Verifone/Transbank:

- Confirm `VERIFONE_POS_ENABLED=true`.
- Confirm `VERIFONE_POS_DRIVER=transbank-pos`.
- Confirm the configured port, mode, and autoconnect setting match the terminal.
- Retry with the terminal connected before kiosk startup when possible.

If terminal sale fails but cash/balance checkout works, collect the terminal status, kiosk logs, and exact transaction time.

## Order And Balance Recovery

Checkout recalculates cart items from server-side products. For face-backed users, the kiosk debits balance before creating the order and attempts to roll back the debit if order persistence fails.

If a customer reports a missing order or incorrect balance:

1. Record the user ID, approximate checkout time, cart total, and visible order number if any.
2. Check `data/orders.json` under the configured data root.
3. Check `server/data/faces.json` under the configured data root.
4. Do not manually edit balances while the kiosk is running.
5. Escalate with both files and logs if the order is missing but the balance changed.

## Escalation Packet

When escalating to engineering, include:

- Kiosk version or git commit if known.
- Startup command and working directory.
- Relevant environment file with secrets redacted.
- `KIOSK_ROOT` and `KIOSK_DATA_ROOT` values.
- Last 200 log lines around the failure.
- A copy of `data/orders.json`, `server/data/faces.json`, and relevant admin JSON if the issue concerns state.
- Printer or terminal model, connection type, and driver name.
- Exact local time of the incident.
