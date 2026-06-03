# Windows Launcher

This launcher is a small WinForms supervisor for the packaged kiosk bundle.

## Scope

- starts the bundled `runtimes/node/node.exe`
- runs `scripts/first-run-install.mjs` before startup so `node_modules` is installed or refreshed from bundled manifests
- runs `scripts/start-production.mjs`
- resolves the bundled app root from the launcher directory itself, a sibling `app` directory, or `KIOSK_APP_ROOT`
- sets `KIOSK_ROOT`, plus bundled Python and InsightFace paths when present
- captures stdout and stderr in-app
- polls the bundled HTTP endpoint
- runs the bundled smoke-test script on demand
- checks GitHub Releases for newer Velopack setup packages
- optionally auto-applies updates when `KIOSK_UPDATE_MODE=auto`
- performs bounded automatic restart after unexpected exits

## Expected Layout

```text
app/
  CafeteriaLauncher.exe
  runtimes/node/node.exe
  package.json
  pnpm-lock.yaml
  pnpm-workspace.yaml
  scripts/start-production.mjs
  scripts/first-run-install.mjs
  server/
  models/
  tools/smoke-test.ps1
```

The launcher never falls back to `pnpm dev` or machine-wide runtimes.

## Build

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows\launcher\build-launcher.ps1 -AppDir .\dist\windows-app\app -Version 0.1.0
```

## Notes

- `KIOSK_APP_ROOT` can override the detected bundled app path for local testing.
- `KIOSK_UPDATE_ENABLED=false` disables GitHub Release polling.
- `KIOSK_UPDATE_REPOSITORY` defaults to `xdfkenny/selfservice-cafeteria`.
- `KIOSK_UPDATE_MODE=prompt` shows a confirmation; `KIOSK_UPDATE_MODE=auto` downloads and launches the updater automatically.
- `KIOSK_UPDATE_ALLOW_PRERELEASES=true` keeps alpha kiosks on prerelease channels.
- `KIOSK_UPDATE_POLL_MINUTES` defaults to 60 and is clamped to at least 5 minutes.
- `KIOSK_GITHUB_TOKEN` can be set for private repositories or higher GitHub API rate limits.
- `node_modules` is intentionally absent from the Velopack payload; first launch needs network access unless the dependencies already exist for the current manifest hash.
- Closing the launcher can either stop the bundled app or leave it running.
- Automatic restart is intentionally bounded to 3 consecutive attempts.
