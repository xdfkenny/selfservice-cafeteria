# Self-Service Cafeteria Installer

This is the new Electron-based installer and runtime launcher for the kiosk.
It replaces the deleted legacy bootstrapper and Velopack/WinForms packaging flow.

The structure is inspired by the public Echoo launcher architecture: a small desktop app supervises the local runtime, exposes health/status controls, and keeps hardware configuration visible. Echoo's driver packages are marked `UNLICENSED`, so this repo does not copy their source.

## Responsibilities

- Start the built Nuxt/Nitro kiosk through Electron's bundled Node runtime.
- Keep app files and writable runtime data separated with `KIOSK_ROOT` and `KIOSK_DATA_ROOT`.
- Run first-run dependency repair through `frontend/scripts/first-run-install.mjs` when needed.
- Show driver readiness for Verifone POS, ESC/POS printer, QR scanner, and camera.
- Keep card processing server-side through `/api/payments/card/*`; raw card data must never enter Electron renderer code.

## Development

Build the kiosk first:

```sh
cd ../frontend
pnpm build
```

Run the launcher in development:

```sh
cd ../installer
pnpm install
pnpm dev
```

Build/package:

```sh
cd installer
pnpm build
pnpm dist
```

## Hardware Environment

Card terminal:

```env
VERIFONE_POS_ENABLED=true
VERIFONE_POS_DRIVER=transbank-pos
VERIFONE_POS_MODE=integrado
VERIFONE_POS_PORT=COM3
VERIFONE_POS_AUTOCONNECT=false
```

Receipt printer:

```env
KIOSK_RECEIPT_PRINTER_ENABLED=true
KIOSK_RECEIPT_PRINTER_NAME=Generic / Text Only
```

QR scanners should prefer USB HID keyboard mode. That avoids native driver risk and works with normal focused inputs.
