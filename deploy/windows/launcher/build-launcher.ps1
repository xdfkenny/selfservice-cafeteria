param(
    [string]$AppDir = "",
    [string]$OutputPath = "",
    [string]$Version = "0.1.0",
    [string]$LauncherName = "CafeteriaLauncher.exe"
)

$ErrorActionPreference = "Stop"

function Write-Info($message) {
    Write-Host "[launcher-build] $message" -ForegroundColor Cyan
}

function Write-Ok($message) {
    Write-Host "[launcher-build] $message" -ForegroundColor Green
}

function Fail($message) {
    throw $message
}

function Find-CSharpCompiler {
    $candidates = @(
        "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\MSBuild\Current\Bin\Roslyn\csc.exe",
        "C:\Program Files (x86)\Microsoft Visual Studio\2019\BuildTools\MSBuild\Current\Bin\Roslyn\csc.exe",
        "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe",
        "C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe"
    )

    foreach ($candidate in $candidates) {
        if (Test-Path $candidate) {
            return $candidate
        }
    }

    return $null
}

function Get-AssemblyVersion($version) {
    $normalized = ($version -split "[-+]", 2)[0]
    $segments = $normalized.Split(".")
    while ($segments.Count -lt 4) {
        $segments += "0"
    }

    return ($segments[0..3] -join ".")
}

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $AppDir) {
    $AppDir = Resolve-Path (Join-Path $scriptDir "..\..\..\dist\windows-app\app")
}

$AppDir = [System.IO.Path]::GetFullPath($AppDir)
if (-not $OutputPath) {
    $OutputPath = Join-Path $AppDir $LauncherName
}

$compiler = Find-CSharpCompiler
if (-not $compiler) {
    Fail "Could not locate a usable C# compiler. Install Visual Studio Build Tools or .NET Framework build tools."
}

$sourceFiles = @(
    (Join-Path $scriptDir "Program.cs"),
    (Join-Path $scriptDir "BundledAppLayout.cs"),
    (Join-Path $scriptDir "GitHubReleaseUpdater.cs"),
    (Join-Path $scriptDir "LauncherForm.cs")
)

foreach ($sourceFile in $sourceFiles) {
    if (-not (Test-Path $sourceFile)) {
        Fail "Launcher source file not found: $sourceFile"
    }
}

$manifestPath = Join-Path $scriptDir "app.manifest"
if (-not (Test-Path $manifestPath)) {
    Fail "Launcher manifest not found: $manifestPath"
}

if (-not (Test-Path $AppDir)) {
    New-Item -ItemType Directory -Path $AppDir -Force | Out-Null
}

$tempDir = Join-Path $env:TEMP ("cafeteria-launcher-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $tempDir -Force | Out-Null

try {
    $assemblyVersion = Get-AssemblyVersion $Version
    $versionFile = Join-Path $tempDir "LauncherVersionInfo.cs"
    Set-Content -Path $versionFile -Encoding ascii -Value @"
using System.Reflection;

[assembly: AssemblyTitle("Self-Service Cafeteria Launcher")]
[assembly: AssemblyDescription("Supervises the bundled Self-Service Cafeteria app runtime.")]
[assembly: AssemblyCompany("Colegio Internacional de Caracas")]
[assembly: AssemblyProduct("Self-Service Cafeteria Launcher")]
[assembly: AssemblyVersion("$assemblyVersion")]
[assembly: AssemblyFileVersion("$assemblyVersion")]
[assembly: AssemblyInformationalVersion("$Version")]
"@

    $compileArgs = @(
        "/target:winexe",
        "/platform:anycpu",
        "/optimize",
        "/nologo",
        "/langversion:latest",
        "/out:`"$OutputPath`"",
        "/win32manifest:`"$manifestPath`"",
        "/reference:System.dll",
        "/reference:System.Core.dll",
        "/reference:System.Drawing.dll",
        "/reference:System.Net.Http.dll",
        "/reference:System.Web.Extensions.dll",
        "/reference:System.Windows.Forms.dll"
    ) + ($sourceFiles | ForEach-Object { "`"$_`"" }) + @("`"$versionFile`"")

    Write-Info "Compiling launcher with $compiler"
    & $compiler @compileArgs
    if ($LASTEXITCODE -ne 0) {
        Fail "Launcher compilation failed with exit code $LASTEXITCODE"
    }

    if (-not (Test-Path $OutputPath)) {
        Fail "Launcher compilation completed without producing $OutputPath"
    }

    $launcherSizeMb = [math]::Round(((Get-Item $OutputPath).Length / 1MB), 2)
    Write-Ok "Launcher built at $OutputPath ($launcherSizeMb MB)"
} finally {
    Remove-Item $tempDir -Recurse -Force -ErrorAction SilentlyContinue
}
