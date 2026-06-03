# Velopack Migration Plan

## Summary

Velopack can be useful for this project, but not while the installer is still provisioning a development stack at install time.

Today the Windows installer:

- extracts the repo into `C:\selfservice-cafeteria`
- installs Node, pnpm, and Python during setup
- runs `pnpm install` and `pip install` on the target machine
- launches `nuxt dev`
- smoke-tests the live dev server

That is a bootstrapper and environment provisioner, not a packaged application.

To make Velopack a good fit, we need to turn the kiosk into a real installable app with:

- a stable app executable
- prebuilt production assets
- bundled runtimes
- controlled first-run Node dependency bootstrap only
- no install-time `pnpm install`
- no install-time `nuxt dev`

## Current Constraints

Current behavior is spread across:

- root setup script: `setup.ps1`
- packaged setup copy: `installer/setup.ps1`
- custom WinForms bootstrapper: `installer/Setup.cs`
- current self-contained build: `installer/build-self-contained.ps1`
- current app entrypoint scripts: `frontend/package.json`

Current pain points:

- Node version drift on the kiosk can break runtime behavior.
- `pnpm install` and `pip install` make setup depend on the target machine state.
- launching `nuxt dev` means the installer depends on a development server, dev telemetry, and dev-time watchers.
- the app is not represented as one versioned desktop artifact.
- updates are effectively "reinstall the whole environment".

## Current Progress

The production-oriented path now exists and has been smoke-tested:

- shared production startup: `frontend/scripts/start-production.mjs`
- local production smoke wrapper: `frontend/scripts/smoke-test-production.ps1`
- Windows bundled-app assembler: `deploy/windows/build-bundled-app.ps1`
- bundled launcher templates: `deploy/windows/templates/start-app.ps1` and `deploy/windows/templates/start-app.cmd`

The bundled Windows app flow now:

- copies the Nuxt/Nitro production output
- copies the Python runtime, virtual environment, and cached face model
- copies Node dependency manifests and installs production `node_modules` on first launcher start
- launches the packaged app through the bundled Node runtime
- passes the same smoke-test suite used by the installer

`deploy/windows/` has also been reduced to one canonical bundle layout so future Velopack work does not have to choose between two incompatible script generations.

## Target End State

The target state is a versioned Windows app, for example `CafeteriaLauncher.exe`, installed and updated by Velopack.

That app should own these responsibilities:

- start the Nuxt/Nitro server using a bundled production build
- start the face-recognition Python worker using a bundled Python runtime
- perform health checks against local services
- show status, diagnostics, and restart controls
- optionally host the UI in WebView2 or launch the kiosk browser

Velopack should own only these responsibilities:

- install app files
- place versions side-by-side
- update the app
- run lightweight install/update hooks
- create shortcuts and app registration

## Recommended Architecture

### 1. Replace Dev Runtime With Production Runtime

Stop launching:

- `pnpm dev`
- `nuxt dev`

Start launching:

- a built Nuxt/Nitro server artifact, for example the generated `.output/server/index.mjs`
- a production client bundle served by Nitro

This changes the frontend from "source code that must be installed and built on the kiosk" into "already-built app files that can be shipped".

### 2. Bundle Node Instead Of Installing Node System-Wide

Do not rely on:

- machine PATH
- globally installed Node
- MSI-installed Node as part of the long-term Velopack path

Instead ship a private Node runtime inside the app bundle, for example:

```text
app/
  runtimes/
    node/
      node.exe
  server/
    .output/
```

Then the launcher always starts the exact bundled `node.exe` against the exact bundled server artifact.

Benefits:

- no PATH drift
- no system Node conflicts
- reproducible runtime behavior

### 3. Bundle Python Runtime And Dependencies

Do not create a fresh venv on the kiosk in the final Velopack design.

Instead prepare a Windows Python runtime artifact during build:

- either a bundled Python installation directory
- or a prebuilt venv-like runtime shipped with required packages

Then ship:

```text
app/
  runtimes/
    python/
  face/
    service/
    models/
```

The launcher starts the bundled Python executable directly.

Benefits:

- no live `pip install`
- no dependency resolution on kiosk machines
- fewer network-time failures

## 4. Move "First Run" Work Out Of The Installer

Velopack install hooks are meant for lightweight tasks, not long-running environment creation.

The installer should not be responsible for:

- dependency installation
- model downloads that can take minutes
- long repair loops
- dev server launches

The launcher should own first-run and repair flows instead:

- install or refresh production Node dependencies from bundled manifests when `node_modules` is missing or stale
- verify required files are present
- verify ports are available
- unpack optional model assets if needed
- perform a one-time data migration if required
- show progress in-app

If a large face model must stay optional, download it from the app after install and cache it in app data.

## 5. Introduce a Real Launcher App

The cleanest Velopack path is not "Velopack installs the repo".
It is "Velopack installs a launcher app plus bundled runtimes and server assets".

Recommended launcher responsibilities:

- process supervisor for Node and Python
- health endpoint checks
- retry and recovery UI
- local log viewer
- smoke-test runner
- kiosk-mode startup

Good implementation options:

- .NET WinForms or WPF launcher
- optional WebView2 shell if we want the kiosk UI embedded instead of opened in a browser

The easiest migration path from today's code is a .NET launcher because `installer/Setup.cs` already proves that path works in this repo.

## 6. Separate Build Pipeline From Install Pipeline

Create a build pipeline that produces a ready-to-run app folder before packaging.

Recommended build stages:

1. install deps on CI/build machine
2. run `nuxt build`
3. collect `.output`
4. collect a pinned Node runtime
5. collect Node dependency manifests for first-run production install
6. collect a pinned Python runtime and packages
7. collect kiosk config templates
8. collect optional face model assets
9. assemble one app directory
10. run smoke tests against the assembled directory, then remove generated `node_modules`
11. package that directory with Velopack

This moves risk from kiosk machines to the build pipeline, where failures are easier to reproduce and fix.

## Proposed Repository Layout

One reasonable target layout:

```text
deploy/
  windows/
    launcher/
    build/
    velopack/
app/
  launcher/
  runtimes/
    node/
    python/
  server/
    .output/
  face/
  config/
```

Suggested transitions:

- keep `installer/` for the current bootstrapper until migration is complete
- add a new `deploy/windows/` pipeline for the future packaged app
- eventually retire `installer/build-self-contained.ps1` and `setup.ps1`

## Migration Phases

### Phase 0: Stabilize What Exists

Goal:

- keep the current installer working while the redesign is built

Status:

- current work here already hardens Node version checks and install behavior

### Phase 1: Productionize Server Startup

Goal:

- prove the app can run without `nuxt dev`

Tasks:

- create a production startup script for the built Nitro output
- update smoke tests to target production startup
- verify P2P and Python integration under production mode

Exit criteria:

- kiosk can run from prebuilt output with no `nuxt dev`; packaged builds install production Node dependencies through the bundled first-run script

### Phase 2: Bundle Private Runtimes

Goal:

- run with bundled Node and Python instead of system installs

Tasks:

- add runtime acquisition scripts for Node and Python
- create a self-contained app directory
- update launcher logic to use absolute bundled runtime paths

Exit criteria:

- app starts correctly on a machine with no global Node or Python

### Phase 3: Build the Launcher

Goal:

- convert the installer UX into a persistent launcher UX

Tasks:

- create `CafeteriaLauncher.exe`
- move smoke tests and health checks into the launcher
- move restart/recovery logic into the launcher
- optionally embed a WebView2 kiosk shell

Exit criteria:

- launcher can start/stop/restart all local services and report status

### Phase 4: Package With Velopack

Goal:

- let Velopack install and update the launcher app

Tasks:

- create Velopack packaging metadata
- wire app startup and update behavior
- move any remaining installer-only tasks into app startup or CI assembly
- publish release artifacts

Exit criteria:

- update path is "ship a new app version", not "re-run machine provisioning"

## What Not To Do

Do not try to make Velopack useful by keeping these patterns unchanged:

- extracting the whole repo to `C:\selfservice-cafeteria`
- running ad hoc `pnpm install` from setup scripts or global package managers on customer machines
- running `pip install` on customer machines
- launching `nuxt dev`
- relying on machine-wide Node/Python state
- using Velopack hooks for long-running setup logic

That path keeps the current fragility and only changes the outer wrapper.

## Recommended Next Step

The next high-value implementation step is:

1. add a production run path for the Nuxt/Nitro app
2. prove local APIs and the Python worker still behave correctly there
3. only then start the launcher and Velopack packaging work

In short:

- first make the kiosk a real app
- then let Velopack distribute that app

## Useful Official References

- Velopack overview: https://docs.velopack.io/
- Velopack installer model: https://docs.velopack.io/packaging/installer
- Velopack bootstrapping: https://docs.velopack.io/packaging/bootstrapping
- Velopack app hooks: https://docs.velopack.io/integration/app-hooks
