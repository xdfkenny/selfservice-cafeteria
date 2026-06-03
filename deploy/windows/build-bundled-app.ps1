# Phase 2 - Assemble a Velopack-ready app folder with private runtimes.

param(
    [string]$RepoRoot = "",
    [string]$OutputDir = "",
    [string]$NodeVersion = "22.22.0",
    [string]$NodeArch = "x64",
    [string]$ModelName = "buffalo_l",
    [string]$LauncherVersion = "0.1.0",
    [switch]$SkipBuild,
    [switch]$SkipSmokeTest
)

$ErrorActionPreference = "Stop"

function Write-Info($message) {
    Write-Host "[bundle] $message" -ForegroundColor Cyan
}

function Write-Ok($message) {
    Write-Host "[bundle] $message" -ForegroundColor Green
}

function Write-Warn($message) {
    Write-Host "[bundle] $message" -ForegroundColor Yellow
}

function Fail($message) {
    throw $message
}

function Copy-Directory($source, $destination) {
    if (-not (Test-Path $source)) {
        Fail "Missing directory: $source"
    }

    New-Item -ItemType Directory -Path $destination -Force | Out-Null
    & robocopy $source $destination /E /NFL /NDL /NJH /NJS /NC /NS /NP /R:2 /W:1 | Out-Null
    $exitCode = $LASTEXITCODE
    if ($exitCode -gt 7) {
        Fail "robocopy failed while copying $source to $destination (exit code $exitCode)"
    }
}

function Remove-DirectoryIfExists($path) {
    if (Test-Path $path) {
        Remove-Item $path -Recurse -Force -ErrorAction SilentlyContinue
    }
}

function Remove-FilePattern($root, $pattern) {
    if (Test-Path $root) {
        Get-ChildItem $root -Recurse -File -Filter $pattern -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue
    }
}

function Prune-NodeRuntime($nodeDir) {
    Write-Info "Pruning Node package-manager files"

    foreach ($path in @(
        (Join-Path $nodeDir "node_modules"),
        (Join-Path $nodeDir "npm"),
        (Join-Path $nodeDir "npm.cmd"),
        (Join-Path $nodeDir "npm.ps1"),
        (Join-Path $nodeDir "npx"),
        (Join-Path $nodeDir "npx.cmd"),
        (Join-Path $nodeDir "npx.ps1"),
        (Join-Path $nodeDir "corepack"),
        (Join-Path $nodeDir "corepack.cmd"),
        (Join-Path $nodeDir "corepack.ps1"),
        (Join-Path $nodeDir "include"),
        (Join-Path $nodeDir "node.lib")
    )) {
        Remove-DirectoryIfExists $path
    }

    Remove-FilePattern $nodeDir "*.pdb"
}

function Prune-PythonRuntime($pythonBaseDir, $venvDir) {
    Write-Info "Pruning non-runtime Python files"

    foreach ($path in @(
        (Join-Path $pythonBaseDir "Doc"),
        (Join-Path $pythonBaseDir "include"),
        (Join-Path $pythonBaseDir "libs"),
        (Join-Path $pythonBaseDir "Scripts"),
        (Join-Path $pythonBaseDir "tcl"),
        (Join-Path $pythonBaseDir "Lib\ensurepip"),
        (Join-Path $pythonBaseDir "Lib\venv"),
        (Join-Path $pythonBaseDir "Lib\test"),
        (Join-Path $pythonBaseDir "Lib\idlelib"),
        (Join-Path $pythonBaseDir "Lib\tkinter"),
        (Join-Path $venvDir "Lib\site-packages\pip"),
        (Join-Path $venvDir "Lib\site-packages\pip-*.dist-info")
    )) {
        Remove-DirectoryIfExists $path
    }

    if (Test-Path (Join-Path $venvDir "Lib\site-packages")) {
        Get-ChildItem (Join-Path $venvDir "Lib\site-packages") -Recurse -Directory -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -in @("__pycache__", "tests", "test") } |
            ForEach-Object { Remove-DirectoryIfExists $_.FullName }
    }

    $venvScriptsDir = Join-Path $venvDir "Scripts"
    if (Test-Path $venvScriptsDir) {
        Get-ChildItem $venvScriptsDir -File -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -notin @("python.exe", "pythonw.exe") } |
            Remove-Item -Force -ErrorAction SilentlyContinue
    }

    Remove-FilePattern $pythonBaseDir "*.pyc"
    Remove-FilePattern $pythonBaseDir "*.pyo"
    Remove-FilePattern $pythonBaseDir "*.pdb"
    Remove-FilePattern $venvDir "*.pyc"
    Remove-FilePattern $venvDir "*.pyo"
    Remove-FilePattern $venvDir "*.pdb"
    Remove-FilePattern $venvDir "*.pyi"
}

function Prune-FaceModelBundle($modelDir) {
    Write-Info "Pruning unused InsightFace model modules"

    $requiredModels = @("det_10g.onnx", "w600k_r50.onnx")
    foreach ($modelName in $requiredModels) {
        $modelPath = Join-Path $modelDir $modelName
        if (-not (Test-Path $modelPath)) {
            Fail "Required InsightFace model file is missing: $modelPath"
        }
    }

    Get-ChildItem $modelDir -File -Filter "*.onnx" -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -notin $requiredModels } |
        Remove-Item -Force -ErrorAction SilentlyContinue
}

function Ensure-FileDownloaded($url, $destination) {
    if ((Test-Path $destination) -and (Get-Item $destination).Length -gt 0) {
        return
    }

    $destinationDir = Split-Path -Parent $destination
    New-Item -ItemType Directory -Path $destinationDir -Force | Out-Null

    Write-Info "Downloading $url"
    $curl = Get-Command curl.exe -ErrorAction SilentlyContinue
    if ($curl) {
        & $curl.Source -fL --retry 3 --retry-all-errors --connect-timeout 30 --max-time 1800 -o $destination $url
        if ($LASTEXITCODE -eq 0 -and (Test-Path $destination) -and (Get-Item $destination).Length -gt 0) {
            return
        }
    }

    Invoke-WebRequest -Uri $url -OutFile $destination -UseBasicParsing -TimeoutSec 1800
    if (-not (Test-Path $destination) -or (Get-Item $destination).Length -le 0) {
        Fail "Download did not produce a valid file: $destination"
    }
}

function Expand-NodeRuntime($zipPath, $destination) {
    $extractRoot = Join-Path $env:TEMP ("cafeteria-node-" + [guid]::NewGuid().ToString("N"))
    New-Item -ItemType Directory -Path $extractRoot -Force | Out-Null

    try {
        Expand-Archive -Path $zipPath -DestinationPath $extractRoot -Force
        $expandedDir = Get-ChildItem $extractRoot -Directory | Select-Object -First 1
        if (-not $expandedDir) {
            Fail "Node archive did not extract a top-level directory."
        }

        Copy-Directory $expandedDir.FullName $destination
    } finally {
        Remove-Item $extractRoot -Recurse -Force -ErrorAction SilentlyContinue
    }
}

function Update-PyVenvConfig($configPath, $pythonBaseDir) {
    if (-not (Test-Path $configPath)) {
        Fail "Missing pyvenv.cfg at $configPath"
    }

    $existingLines = Get-Content $configPath
    $newLines = foreach ($line in $existingLines) {
        if ($line -like "home = *") {
            "home = $pythonBaseDir"
        } elseif ($line -like "executable = *") {
            "executable = $(Join-Path $pythonBaseDir 'python.exe')"
        } elseif ($line -like "command = *") {
            "command = bundled-runtime"
        } else {
            $line
        }
    }

    if (-not ($newLines | Where-Object { $_ -like "home = *" })) {
        $newLines += "home = $pythonBaseDir"
    }

    if (-not ($newLines | Where-Object { $_ -like "executable = *" })) {
        $newLines += "executable = $(Join-Path $pythonBaseDir 'python.exe')"
    }

    if (-not ($newLines | Where-Object { $_ -like "command = *" })) {
        $newLines += "command = bundled-runtime"
    }

    Set-Content -Path $configPath -Value ($newLines -join "`r`n") -Encoding ascii
}

function Write-JsonFile($path, $value) {
    $json = $value | ConvertTo-Json -Depth 10
    Set-Content -Path $path -Value ($json + "`r`n") -Encoding utf8
}

function Remove-BootstrapNodeDependencies($appRoot) {
    foreach ($relativePath in @("node_modules", ".output\node_modules", ".output\server\node_modules", ".bootstrap")) {
        $target = Join-Path $appRoot $relativePath
        if (Test-Path $target) {
            Write-Info "Removing first-run dependency artifact $relativePath from bundle output"
            Remove-Item $target -Recurse -Force
        }
    }
}

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $RepoRoot) {
    $RepoRoot = Resolve-Path (Join-Path $scriptDir "..\..")
}
if (-not $OutputDir) {
    $OutputDir = Join-Path $RepoRoot "dist\windows-app"
}

$frontendDir = Join-Path $RepoRoot "frontend"
$pythonSourceDir = Join-Path $frontendDir "server\python"
$pythonVenvDir = Join-Path $pythonSourceDir ".venv"
$pythonVenvExe = Join-Path $pythonVenvDir "Scripts\python.exe"
$nodeCacheDir = Join-Path $scriptDir ".runtime-cache\node"
$nodeZipPath = Join-Path $nodeCacheDir "node-v$NodeVersion-win-$NodeArch.zip"
$nodeUrl = "https://nodejs.org/dist/v$NodeVersion/node-v$NodeVersion-win-$NodeArch.zip"
$modelSourceDir = Join-Path $env:USERPROFILE ".insightface\models\$ModelName"
$templatesDir = Join-Path $scriptDir "templates"
$launcherBuildScript = Join-Path $scriptDir "launcher\build-launcher.ps1"
$bundleRoot = Join-Path $OutputDir "app"
$bundleNodeDir = Join-Path $bundleRoot "runtimes\node"
$bundlePythonBaseDir = Join-Path $bundleRoot "runtimes\python\base"
$bundleVenvDir = Join-Path $bundleRoot "server\python\.venv"
$bundleVenvExe = Join-Path $bundleVenvDir "Scripts\python.exe"
$bundleModelDir = Join-Path $bundleRoot "models\insightface\models\$ModelName"

Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "  Bundled Windows App Build" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

if (-not (Test-Path $frontendDir)) {
    Fail "Frontend directory not found: $frontendDir"
}

if (-not (Test-Path $pythonVenvExe)) {
    Fail "Python virtual environment is missing at $pythonVenvExe. Run setup first."
}

if (-not (Test-Path $modelSourceDir)) {
    Fail "InsightFace model cache is missing at $modelSourceDir. Warm the model before bundling."
}

if (-not (Test-Path (Join-Path $templatesDir "start-app.ps1"))) {
    Fail "Missing bundled app launcher template in $templatesDir"
}

if (-not (Test-Path $launcherBuildScript)) {
    Fail "Missing Windows launcher build script at $launcherBuildScript"
}

if (-not $SkipBuild) {
    Write-Info "Running production build in $frontendDir"
    Push-Location $frontendDir
    $previousScriptShell = $env:npm_config_script_shell
    $previousUpperScriptShell = $env:NPM_CONFIG_SCRIPT_SHELL
    try {
        $env:npm_config_script_shell = "powershell.exe"
        $env:NPM_CONFIG_SCRIPT_SHELL = "powershell.exe"
        & pnpm build
        if ($LASTEXITCODE -ne 0) {
            Fail "pnpm build failed with exit code $LASTEXITCODE"
        }
    } finally {
        if ($null -eq $previousScriptShell) {
            Remove-Item Env:npm_config_script_shell -ErrorAction SilentlyContinue
        } else {
            $env:npm_config_script_shell = $previousScriptShell
        }

        if ($null -eq $previousUpperScriptShell) {
            Remove-Item Env:NPM_CONFIG_SCRIPT_SHELL -ErrorAction SilentlyContinue
        } else {
            $env:NPM_CONFIG_SCRIPT_SHELL = $previousUpperScriptShell
        }

        Pop-Location
    }
}

$outputEntry = Join-Path $frontendDir ".output\server\index.mjs"
if (-not (Test-Path $outputEntry)) {
    Fail "Missing production server entry: $outputEntry"
}

$pythonBaseDir = (& $pythonVenvExe -c "import sys; print(sys.base_prefix)") | Select-Object -First 1
$pythonVersion = (& $pythonVenvExe -c "import sys; print('.'.join(map(str, sys.version_info[:3])))") | Select-Object -First 1

if (-not $pythonBaseDir -or -not (Test-Path $pythonBaseDir)) {
    Fail "Could not resolve the Python base runtime for the current virtual environment."
}

Write-Info "Preparing output directory at $OutputDir"
if (Test-Path $OutputDir) {
    Remove-Item $OutputDir -Recurse -Force
}

New-Item -ItemType Directory -Path $bundleRoot -Force | Out-Null

Write-Info "Acquiring private Node runtime $NodeVersion"
Ensure-FileDownloaded -url $nodeUrl -destination $nodeZipPath
Expand-NodeRuntime -zipPath $nodeZipPath -destination $bundleNodeDir
Prune-NodeRuntime -nodeDir $bundleNodeDir

$bundledNodeExe = Join-Path $bundleNodeDir "node.exe"
if (-not (Test-Path $bundledNodeExe)) {
    Fail "Bundled Node executable was not found at $bundledNodeExe"
}

Write-Info "Copying Python base runtime from $pythonBaseDir"
Copy-Directory $pythonBaseDir $bundlePythonBaseDir

Write-Info "Copying Python virtual environment"
Copy-Directory $pythonVenvDir $bundleVenvDir
Update-PyVenvConfig -configPath (Join-Path $bundleVenvDir "pyvenv.cfg") -pythonBaseDir $bundlePythonBaseDir
Prune-PythonRuntime -pythonBaseDir $bundlePythonBaseDir -venvDir $bundleVenvDir

if (-not (Test-Path $bundleVenvExe)) {
    Fail "Bundled Python virtual environment is missing python.exe"
}

$bundledBasePrefix = (& $bundleVenvExe -c "import sys; print(sys.base_prefix)") | Select-Object -First 1
if ($bundledBasePrefix -ne $bundlePythonBaseDir) {
    Fail "Bundled Python virtual environment still points to $bundledBasePrefix instead of $bundlePythonBaseDir"
}
Prune-PythonRuntime -pythonBaseDir $bundlePythonBaseDir -venvDir $bundleVenvDir

Write-Info "Copying built Nuxt/Nitro output"
Copy-Directory (Join-Path $frontendDir ".output") (Join-Path $bundleRoot ".output")

Write-Info "Skipping node_modules copy; dependencies install on first bundled startup"

Write-Info "Copying Python service sources"
$bundlePythonSourceDir = Join-Path $bundleRoot "server\python"
New-Item -ItemType Directory -Path $bundlePythonSourceDir -Force | Out-Null
$excludedPythonSourceNames = @(".venv", "__pycache__", "test_ipc_stress.py", "test_pipe_stress.py")
Get-ChildItem $pythonSourceDir -Force | Where-Object { $_.Name -notin $excludedPythonSourceNames } | ForEach-Object {
    $destination = Join-Path $bundlePythonSourceDir $_.Name
    if ($_.PSIsContainer) {
        Copy-Directory $_.FullName $destination
    } else {
        Copy-Item $_.FullName $destination -Force
    }
}

Write-Info "Copying mutable data scaffolding"
New-Item -ItemType Directory -Path (Join-Path $bundleRoot "data") -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $bundleRoot "server\data") -Force | Out-Null
if (Test-Path (Join-Path $frontendDir "server\data")) {
    Copy-Directory (Join-Path $frontendDir "server\data") (Join-Path $bundleRoot "server\data")
}

Write-Info "Copying cached face model $ModelName"
Copy-Directory $modelSourceDir $bundleModelDir
Prune-FaceModelBundle -modelDir $bundleModelDir

Write-Info "Copying app startup assets"
New-Item -ItemType Directory -Path (Join-Path $bundleRoot "scripts") -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $bundleRoot "tools") -Force | Out-Null
Copy-Item (Join-Path $frontendDir "scripts\start-production.mjs") (Join-Path $bundleRoot "scripts\start-production.mjs") -Force
Copy-Item (Join-Path $frontendDir "scripts\first-run-install.mjs") (Join-Path $bundleRoot "scripts\first-run-install.mjs") -Force
Copy-Item (Join-Path $templatesDir "start-app.ps1") (Join-Path $bundleRoot "start.ps1") -Force
Copy-Item (Join-Path $templatesDir "start-app.cmd") (Join-Path $bundleRoot "start.cmd") -Force
Copy-Item (Join-Path $RepoRoot "installer\smoke-test.ps1") (Join-Path $bundleRoot "tools\smoke-test.ps1") -Force

Write-Info "Copying Node dependency manifests and environment files"
foreach ($packageFile in @("package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", ".npmrc")) {
    $sourcePath = Join-Path $frontendDir $packageFile
    if (Test-Path $sourcePath) {
        Copy-Item $sourcePath (Join-Path $bundleRoot $packageFile) -Force
    }
}
foreach ($envFile in @(".env", ".env.local", ".env.example")) {
    $sourcePath = Join-Path $frontendDir $envFile
    if (Test-Path $sourcePath) {
        Copy-Item $sourcePath (Join-Path $bundleRoot $envFile) -Force
    }
}

Write-Info "Compiling Windows launcher"
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $launcherBuildScript -AppDir $bundleRoot -Version $LauncherVersion
if ($LASTEXITCODE -ne 0) {
    Fail "Launcher build failed with exit code $LASTEXITCODE"
}

$manifest = [ordered]@{
    schemaVersion = 1
    appName = "Self-Service Cafeteria"
    generatedAt = (Get-Date).ToString("o")
    layout = [ordered]@{
        appRoot = "."
        nodeExecutable = "runtimes/node/node.exe"
        pythonBaseDir = "runtimes/python/base"
        pythonExecutable = "server/python/.venv/Scripts/python.exe"
        serverEntry = ".output/server/index.mjs"
        startScript = "scripts/start-production.mjs"
        dependencyBootstrap = "scripts/first-run-install.mjs"
        mainExecutable = "CafeteriaLauncher.exe"
        faceService = "server/python/face_service.py"
        faceModelRoot = "models/insightface"
        envFiles = @(".env.local", ".env", ".env.example")
        dependencyManifests = @("package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", ".npmrc")
        nodeModules = "node_modules"
        nodeModulesInstalledOnFirstRun = $true
        smokeTest = "tools/smoke-test.ps1"
        mutableDirs = @("data", "server/data")
    }
    versions = [ordered]@{
        node = $NodeVersion
        python = $pythonVersion
        faceModel = $ModelName
    }
}

Write-Info "Writing runtime manifest"
Write-JsonFile -path (Join-Path $bundleRoot "runtime-manifest.json") -value $manifest

Write-Ok "Bundled app assembled at $bundleRoot"

if (-not $SkipSmokeTest) {
    Write-Info "Running bundled app smoke test"
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $scriptDir "smoke-test-app-bundle.ps1") -AppDir $bundleRoot
    if ($LASTEXITCODE -ne 0) {
        Fail "Bundled app smoke test failed with exit code $LASTEXITCODE"
    }
    Remove-BootstrapNodeDependencies $bundleRoot
}

Remove-BootstrapNodeDependencies $bundleRoot

Write-Host ""
Write-Host "==========================================" -ForegroundColor Green
Write-Host "  Bundled App Ready" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Output: $bundleRoot" -ForegroundColor Cyan
Write-Host "Launch: [app]/CafeteriaLauncher.exe or [app]/start.cmd" -ForegroundColor Gray
Write-Host ""
