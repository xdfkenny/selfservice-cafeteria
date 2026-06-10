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

## Release Publishing

Signed releases use Electron Builder with GitHub Releases as the update feed. The tag/manual release workflow runs the frontend and installer quality gates, applies the release version to `installer/package.json`, verifies signing/update environment, and then runs:

```sh
pnpm run dist:publish
```

Required release environment:

```env
ELECTRON_BUILDER_CHANNEL=latest
GH_TOKEN=<github release token>
WIN_CSC_LINK=<base64-or-url-to-windows-signing-cert>
WIN_CSC_KEY_PASSWORD=<certificate password>
```

Face-enabled releases also require the offline Python/runtime assets before publishing:

- `frontend/runtimes/python/base/`
- `frontend/models/insightface/models/buffalo_l/det_10g.onnx`
- `frontend/models/insightface/models/buffalo_l/w600k_r50.onnx`

Set `KIOSK_FACE_CAMERA_ENABLED=false` only for an intentional no-face installer build. The release preflight enforces the face assets by default so signed installers do not rely on a slow runtime model download at the kiosk.

For local preflight without publishing:

```sh
node scripts/verify-release-env.mjs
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
