# Velopack Packaging

This directory wraps the verified bundled app output with Velopack packaging metadata.

## Files

- `metadata.json`: canonical app identity, version, and bundle paths
- `release-notes.md`: default release notes for the next package
- `pack-velopack.ps1`: build the bundled app and then call `vpk pack`

## Prerequisite

Velopack's `vpk` CLI is not vendored in this repository. The official docs describe it as a .NET tool, so packaging requires a machine with the .NET SDK plus `vpk` installed.

Typical setup:

```powershell
dotnet tool install -g vpk
```

## Usage

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows\velopack\pack-velopack.ps1
```

To only assemble the bundle and launcher without running Velopack:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\windows\velopack\pack-velopack.ps1 -SkipPackaging
```
