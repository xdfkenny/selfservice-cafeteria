# Self-Service Cafeteria - Self-Contained Windows Installer

## Overview

A one-click `.exe` installer that contains **the entire project** and automatically installs everything on a fresh Windows machine to `C:\selfservice-cafeteria\`.

## New Feature: Automatic Smoke Testing

After installation completes, the installer will:
1. **Launch Nuxt dev server** in a separate terminal window
2. **Wait 60 seconds** for the server to initialize
3. **Run smoke tests** against all critical endpoints:
   - P2P networking (`/api/p2p/peers`, `/api/p2p/products`, `/api/p2p/announcements`)
   - Face recognition (`/api/auth/recognize-face`, `/api/admin/faces`)
   - Authentication (`/api/auth/verify-pin`)
   - Products API (`/api/products`, `/api/products/meal-of-the-day`)
   - Orders (`/api/orders`)
   - User services (`/api/user/profile`, `/api/user/balance`)
   - Admin dashboard (`/api/admin/dashboard`, `/api/admin/orders`)
   - Announcements (`/api/announcements`)
4. **Show results** - Green = all passed, Yellow = some warnings
5. **Finish** - Installer closes, Nuxt server keeps running!

The Nuxt dev server runs in its own terminal window and stays running after the installer finishes, so the system is immediately usable.

## What It Does

1. **Extracts project files** to `C:\selfservice-cafeteria\`
2. **Installs Node.js 22 LTS** - JavaScript runtime
3. **Installs pnpm** - Package manager
4. **Installs Python 3.12** - For face recognition backend
5. **Creates Python virtual environment** - Isolated Python packages
6. **Installs all npm dependencies** - Frontend packages via pnpm
7. **Installs Python packages** - opencv-python, insightface, onnxruntime, fastapi, uvicorn, etc.
8. **Downloads face recognition model** - buffalo_l model (~275MB)
9. **Sets up environment** - Creates `.env` from `.env.example`
10. **Installs JetBrainsMono Nerd Font** - Terminal font with icons
11. **Launches Nuxt dev** - Starts the development server
12. **Runs smoke tests** - Verifies all critical endpoints work

## Files

```
installer/
├── Setup.cs                   # C# Windows Forms UI source
├── build-self-contained.ps1   # PowerShell build script
├── build.bat                  # Wrapper to run build script
├── smoke-test.ps1             # Smoke test script (tests all APIs)
├── app.manifest               # Admin privileges manifest
└── README.md                  # This file

dist/
└── Setup.exe                  # Compiled self-contained installer
```

## Building the Installer

### Prerequisites
- Windows 10/11
- .NET Framework 4.5+ (comes pre-installed on Windows)
- PowerShell 5.1+

### Quick Build

```batch
cd installer
build.bat
```

### Manual Build

```powershell
# Run the build script
powershell -ExecutionPolicy Bypass -File installer/build-self-contained.ps1

# Or with custom paths:
powershell -ExecutionPolicy Bypass -File installer/build-self-contained.ps1 `
    -SourceDir "D:\selfservice-cafeteria\package" `
    -InstallerDir "D:\selfservice-cafeteria\installer" `
    -OutputDir "D:\selfservice-cafeteria\dist"
```

## What's Inside the .exe

The `Setup.exe` file contains:
- All project source code from `package/` folder (as project.zip)
- Smoke test script (`smoke-test.ps1`)
- Everything needed to bootstrap and verify the system

**Excluded from bundle:**
- `.md` files
- `.git` folder and git config files
- `node_modules/` (installed at runtime)
- `.nuxt/` and `.output/` (build artifacts)
- `.venv/` (created at runtime)
- Python cache files (`__pycache__`, `*.pyc`)
- Local environment files (`.env.local`)

## Usage

1. Copy `dist\Setup.exe` to the target machine
2. **Double-click to run** (will request Administrator privileges via UAC)
3. The installer will:
   - Show a dark-themed progress window
   - Extract all files to `C:\selfservice-cafeteria\`
   - Install all prerequisites automatically
   - Stream live output with color-coded status
   - Launch Nuxt dev server in a separate terminal
   - Wait 60 seconds for server initialization
   - Run smoke tests against all endpoints
   - Show pass/fail results
   - Complete in 5-15 minutes depending on internet speed
4. **The Nuxt server keeps running** in its own window after the installer finishes!

## Flow Diagram

```
User clicks Setup.exe
       |
       v
Extract project to C:\selfservice-cafeteria\
       |
       v
Run setup.ps1 (installs Node.js, Python, deps)
       |
       v
Setup.ps1 finishes
       |
       v
Launch Nuxt dev in EXTERNAL terminal window
       |
       v
Wait 60 seconds for server startup
       |
       v
Run smoke-test.ps1 (tests 15+ endpoints)
       |
       v
Show results (PASS/FAIL)
       |
       v
Installer finishes
       |
       +---> Nuxt server KEEPS RUNNING in other window
       +---> System is ready to use at http://localhost:3000
```

## Target Machine Requirements

- **Windows 10/11** (64-bit)
- **Administrator privileges** (for installing Node.js/Python)
- **Internet connection** (for downloading runtime dependencies)
- **~2 GB disk space** (for project + dependencies + model)

## Installer UI Features

- **Dark theme** - Catppuccin Mocha-inspired colors
- **Live output** - Real-time color-coded log streaming
- **Progress tracking** - Shows file extraction and installation progress
- **Step indicators** - Current installation step in status bar
- **Smoke test results** - Color-coded PASS/FAIL for each endpoint
- **Cancellation** - Can cancel mid-installation
- **Smart close** - Asks if you want to stop the Nuxt server when closing
- **Auto-cleanup** - Removes temporary files on exit

## What Gets Installed Where

```
C:\selfservice-cafeteria\
├── frontend\              # Nuxt.js frontend application
│   ├── server\            # API routes and Python backend
│   ├── components\        # Vue components
│   ├── composables\       # Vue composables
│   ├── stores\            # Pinia stores
│   ├── pages\             # Nuxt pages
│   ├── assets\            # Static assets
│   └── ...
├── backend-local\         # Local backend API mocks
├── shared\                # Shared TypeScript types
├── setup.ps1              # Setup script (for re-runs)
└── .env                   # Environment configuration
```

## Post-Installation

After the installer completes:

```batch
# The server is already running!
# Just open your browser:
http://localhost:3000

# Or to stop/restart the server:
# Close the terminal window, or press Ctrl+C in it

# To start manually later:
cd C:\selfservice-cafeteria\frontend
pnpm dev
```

## Smoke Test Details

The smoke test verifies these endpoints:

| Endpoint | Expected | What it tests |
|----------|----------|---------------|
| `GET /` | 200 | Main page loads |
| `GET /api/p2p/peers` | 200/401 | P2P networking |
| `GET /api/p2p/products` | 200/401 | P2P cache sharing |
| `GET /api/p2p/announcements` | 200/401 | P2P announcements |
| `POST /api/auth/verify-pin` | 200/400/401 | PIN authentication |
| `POST /api/auth/recognize-face` | 200/400/401/422 | Face recognition |
| `GET /api/admin/faces` | 200/401 | Face data management |
| `GET /api/products` | 200 | Product catalog |
| `GET /api/products/meal-of-the-day` | 200 | Daily specials |
| `GET /api/admin/dashboard` | 200/401 | Admin dashboard |
| `GET /api/admin/orders` | 200/401 | Order management |
| `GET /api/user/profile` | 200/401 | User profiles |
| `GET /api/user/balance` | 200/401 | User balances |
| `GET /api/orders` | 200/401 | Orders API |
| `GET /api/announcements` | 200 | Announcements |

HTTP 401 responses are considered **PASS** for authenticated endpoints (means the server is working, just needs login).

## Troubleshooting

### "Windows protected your PC"
Right-click → Properties → Unblock → OK

### Antivirus false positive
Some antivirus may flag the .exe. Add an exclusion or compile yourself.

### "Could not find a part of the path"
Ensure you have write access to `C:\` drive.

### Smoke test fails
- Server may need more time on first boot
- Face recognition model may still be downloading
- Check the Nuxt server terminal window for errors
- Wait a bit and refresh http://localhost:3000 manually

### Nuxt server doesn't start
- Check that Node.js and pnpm installed correctly
- Try running `pnpm dev` manually in the frontend folder
- Check Windows Defender isn't blocking Node.js

### Build fails with "csc.exe not found"
Install .NET Framework Developer Pack from Microsoft.

## Architecture

```
Setup.exe (C# WinForms + Embedded ZIP + Embedded smoke-test.ps1)
    |
    +-- Extracts project.zip to C:\selfservice-cafeteria\
    |
    +-- Runs setup.ps1 (installs Node.js, Python, deps)
    |
    +-- Launches nuxt dev in external cmd window
    |
    +-- Waits 60s
    |
    +-- Runs smoke-test.ps1 against localhost:3000
    |
    +-- Shows pass/fail results
```

## Customization

### Change install location
Edit `installer/Setup.cs`:
```csharp
extractPath = @"C:\selfservice-cafeteria";
```

### Change wait time before smoke test
Edit `installer/Setup.cs`, find:
```csharp
if (secondsElapsed >= 60)
```
Change `60` to desired seconds.

### Add more smoke tests
Edit `installer/smoke-test.ps1`, add to `$tests` array:
```powershell
@{ Name = "My API"; Url = "/api/my-endpoint"; Method = "GET"; ExpectCode = 200 }
```

### Change bundled source
Edit `installer/build-self-contained.ps1`:
```powershell
[string]$SourceDir = "D:\selfservice-cafeteria\package",
```

## Security Notes

- Requests admin rights (required for Node.js/Python system-wide installation)
- Downloads software from official sources only
- Uses HTTPS for all downloads
- Extracted files placed in predictable location `C:\selfservice-cafeteria\`
- No registry modifications beyond what Node.js/Python installers perform
