# Phase 2 - Start the assembled app bundle with private runtimes and smoke test it.

param(
    [string]$AppDir = "",
    [string]$BaseUrl = "",
    [string]$P2PUrl = "",
    [int]$TimeoutSeconds = 20,
    [int]$MaxWaitSeconds = 180
)

$ErrorActionPreference = "Stop"

function Write-Info($message) {
    Write-Host "[bundle-smoke] $message" -ForegroundColor Cyan
}

function Write-Warn($message) {
    Write-Host "[bundle-smoke] $message" -ForegroundColor Yellow
}

function Read-EnvFile($path) {
    $values = @{}

    if (-not (Test-Path $path)) {
        return $values
    }

    foreach ($line in Get-Content $path) {
        $trimmed = $line.Trim()
        if (-not $trimmed -or $trimmed.StartsWith("#")) {
            continue
        }

        $separator = $trimmed.IndexOf("=")
        if ($separator -lt 1) {
            continue
        }

        $key = $trimmed.Substring(0, $separator).Trim()
        $value = $trimmed.Substring($separator + 1).Trim()
        if (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'"))) {
            $value = $value.Substring(1, $value.Length - 2)
        }

        if ($key) {
            $values[$key] = $value
        }
    }

    return $values
}

function Get-ResolvedHost($hostValue) {
    if ([string]::IsNullOrWhiteSpace($hostValue) -or $hostValue -in @("0.0.0.0", "::", "::0", "*", "+")) {
        return "localhost"
    }

    return $hostValue
}

function Get-ResolvedBundleUrls($appDir) {
    $envValues = @{}

    foreach ($envPath in @(
        (Join-Path $appDir ".env.local"),
        (Join-Path $appDir ".env"),
        (Join-Path $appDir "config\.env.local"),
        (Join-Path $appDir "config\.env")
    )) {
        foreach ($entry in (Read-EnvFile $envPath).GetEnumerator()) {
            if (-not $envValues.ContainsKey($entry.Key)) {
                $envValues[$entry.Key] = $entry.Value
            }
        }
    }

    $nitroHost = if ($env:HOST) { $env:HOST } elseif ($env:NITRO_HOST) { $env:NITRO_HOST } elseif ($envValues["HOST"]) { $envValues["HOST"] } else { $envValues["NITRO_HOST"] }
    $nitroPort = if ($env:PORT) { $env:PORT } elseif ($env:NITRO_PORT) { $env:NITRO_PORT } elseif ($envValues["PORT"]) { $envValues["PORT"] } else { $envValues["NITRO_PORT"] }
    $p2pPort = if ($env:P2P_PORT) { $env:P2P_PORT } else { $envValues["P2P_PORT"] }
    $resolvedHost = Get-ResolvedHost $nitroHost

    if (-not $nitroPort) {
        $nitroPort = "3000"
    }

    if (-not $p2pPort) {
        $p2pPort = "3001"
    }

    return @{
        BaseUrl = "http://{0}:{1}" -f $resolvedHost, $nitroPort
        P2PUrl = "http://{0}:{1}" -f $resolvedHost, $p2pPort
    }
}

function Show-LogFile($label, $path) {
    if (-not (Test-Path $path)) {
        return
    }

    $content = Get-Content $path -Raw
    if ([string]::IsNullOrWhiteSpace($content)) {
        return
    }

    Write-Host ""
    Write-Host "=== $label ===" -ForegroundColor DarkGray
    Write-Host $content
}

function ConvertTo-ProcessArgumentString([string[]]$argumentList) {
    $quoted = foreach ($argument in $argumentList) {
        if ($null -eq $argument) {
            '""'
            continue
        }

        $escaped = $argument.Replace('"', '\"')
        if ($escaped.IndexOfAny([char[]]@(' ', "`t", '"')) -ge 0) {
            '"' + $escaped + '"'
        } else {
            $escaped
        }
    }

    return [string]::Join(' ', $quoted)
}

function Start-BackgroundProcess($filePath, $workingDirectory, [string[]]$argumentList, [string]$stdoutPath = "", [string]$stderrPath = "") {
    $startInfo = New-Object System.Diagnostics.ProcessStartInfo
    $startInfo.FileName = $filePath
    $startInfo.Arguments = ConvertTo-ProcessArgumentString $argumentList
    $startInfo.WorkingDirectory = $workingDirectory
    $startInfo.UseShellExecute = $false
    $startInfo.CreateNoWindow = $true

    $captureStdout = -not [string]::IsNullOrWhiteSpace($stdoutPath)
    $captureStderr = -not [string]::IsNullOrWhiteSpace($stderrPath)
    $startInfo.RedirectStandardOutput = $captureStdout
    $startInfo.RedirectStandardError = $captureStderr

    if ([string]::IsNullOrWhiteSpace($startInfo.EnvironmentVariables["P2P_SHARED_SECRET"]) -and [string]::IsNullOrWhiteSpace($startInfo.EnvironmentVariables["NUXT_P2P_SECRET"])) {
        $startInfo.EnvironmentVariables["P2P_ENABLED"] = "false"
        $startInfo.EnvironmentVariables["NUXT_PUBLIC_P2P_ENABLED"] = "false"
    }

    $process = New-Object System.Diagnostics.Process
    $process.StartInfo = $startInfo

    if ($captureStdout) {
        New-Item -ItemType File -Path $stdoutPath -Force | Out-Null
        $process.add_OutputDataReceived({
            param($sender, $eventArgs)
            if ($eventArgs.Data -ne $null) {
                Add-Content -Path $stdoutPath -Value $eventArgs.Data -Encoding utf8
            }
        })
    }

    if ($captureStderr) {
        New-Item -ItemType File -Path $stderrPath -Force | Out-Null
        $process.add_ErrorDataReceived({
            param($sender, $eventArgs)
            if ($eventArgs.Data -ne $null) {
                Add-Content -Path $stderrPath -Value $eventArgs.Data -Encoding utf8
            }
        })
    }

    if (-not $process.Start()) {
        throw "Failed to start process: $filePath"
    }

    if ($captureStdout) {
        $process.BeginOutputReadLine()
    }

    if ($captureStderr) {
        $process.BeginErrorReadLine()
    }

    return $process
}

function Get-ReadyStatusCode($uri, $timeoutSeconds) {
    $request = [System.Net.HttpWebRequest]::Create($uri)
    $request.Method = "GET"
    $request.Timeout = $timeoutSeconds * 1000
    $request.ReadWriteTimeout = $timeoutSeconds * 1000
    $request.AllowAutoRedirect = $true

    try {
        $response = [System.Net.HttpWebResponse]$request.GetResponse()
        try {
            return [int]$response.StatusCode
        } finally {
            $response.Close()
        }
    } catch [System.Net.WebException] {
        if ($_.Exception.Response) {
            $response = [System.Net.HttpWebResponse]$_.Exception.Response
            try {
                return [int]$response.StatusCode
            } finally {
                $response.Close()
            }
        }

        throw
    }
}

if (-not $AppDir) {
    $scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
    $AppDir = Resolve-Path (Join-Path $scriptDir "..\..\dist\windows-app\app")
}

$AppDir = Resolve-Path $AppDir

$nodeExe = Join-Path $AppDir "runtimes\node\node.exe"
$firstRunInstallScript = Join-Path $AppDir "scripts\first-run-install.mjs"
$entryScript = Join-Path $AppDir "scripts\start-production.mjs"
$smokeScript = Join-Path $AppDir "tools\smoke-test.ps1"
$logId = [guid]::NewGuid().ToString("N")
$stdoutLog = Join-Path $env:TEMP "cafeteria-bundle-$logId.out.log"
$stderrLog = Join-Path $env:TEMP "cafeteria-bundle-$logId.err.log"

if (-not (Test-Path $nodeExe)) {
    throw "Bundled Node runtime not found: $nodeExe"
}

if (-not (Test-Path $entryScript)) {
    throw "Bundled production entrypoint not found: $entryScript"
}

if (-not (Test-Path $firstRunInstallScript)) {
    throw "Bundled dependency bootstrap script not found: $firstRunInstallScript"
}

if (-not (Test-Path $smokeScript)) {
    throw "Bundled smoke test script not found: $smokeScript"
}

$resolvedUrls = Get-ResolvedBundleUrls $AppDir
if (-not $BaseUrl) {
    $BaseUrl = $resolvedUrls.BaseUrl
}
if (-not $P2PUrl) {
    $P2PUrl = $resolvedUrls.P2PUrl
}

$bundleSmokeExitCode = 0

Push-Location $AppDir
try {
    Write-Info "Preparing bundled app Node dependencies"
    & $nodeExe $firstRunInstallScript
    if ($LASTEXITCODE -ne 0) {
        throw "Bundled dependency bootstrap failed with exit code $LASTEXITCODE."
    }

    Write-Info "Starting bundled app from $entryScript"
    Write-Info "Smoke target main server: $BaseUrl"
    Write-Info "Smoke target P2P server: $P2PUrl"
    $serverProcess = Start-BackgroundProcess -filePath $nodeExe -workingDirectory $AppDir -argumentList @(
        $entryScript
    ) -stdoutPath $stdoutLog -stderrPath $stderrLog

    try {
        $serverReady = $false
        $deadline = (Get-Date).AddSeconds($MaxWaitSeconds)

        Write-Info "Waiting for the bundled app to become ready at $BaseUrl"
        while (-not $serverReady -and (Get-Date) -lt $deadline) {
            if ($serverProcess.HasExited) {
                throw "Bundled app exited early with code $($serverProcess.ExitCode)."
            }

            try {
                $statusCode = Get-ReadyStatusCode "$BaseUrl/" 5
                if ($statusCode -ge 200 -and $statusCode -lt 500) {
                    $serverReady = $true
                    break
                }
            } catch {
            }

            Start-Sleep -Seconds 2
        }

        if (-not $serverReady) {
            throw "Bundled app did not respond within $MaxWaitSeconds seconds."
        }

        Write-Info "Main server is responding; running the bundled smoke test"
        & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $smokeScript `
            -BaseUrl $BaseUrl `
            -P2PUrl $P2PUrl `
            -TimeoutSeconds $TimeoutSeconds `
            -MaxWaitSeconds $MaxWaitSeconds

        $smokeExitCode = $LASTEXITCODE

        if ($serverProcess.HasExited -and $serverProcess.ExitCode -ne 0) {
            Write-Warn "Bundled app exited during smoke tests with code $($serverProcess.ExitCode)."
            Show-LogFile "Bundled stdout" $stdoutLog
            Show-LogFile "Bundled stderr" $stderrLog
            $bundleSmokeExitCode = $serverProcess.ExitCode
        } elseif ($smokeExitCode -ne 0) {
            Show-LogFile "Bundled stdout" $stdoutLog
            Show-LogFile "Bundled stderr" $stderrLog
            $bundleSmokeExitCode = $smokeExitCode
        } else {
            $bundleSmokeExitCode = 0
        }
    } catch {
        Write-Warn $_.Exception.Message
        Show-LogFile "Bundled stdout" $stdoutLog
        Show-LogFile "Bundled stderr" $stderrLog
        $bundleSmokeExitCode = 1
    } finally {
        if ($serverProcess -and -not $serverProcess.HasExited) {
            Write-Info "Stopping bundled app after smoke test"
            Stop-Process -Id $serverProcess.Id -Force
        }

        if ($serverProcess) {
            try {
                [void]$serverProcess.WaitForExit(10000)
            } catch {
            }

            $serverProcess.Dispose()
        }

        Remove-Item $stdoutLog, $stderrLog -ErrorAction SilentlyContinue
    }
} finally {
    Pop-Location
}

exit $bundleSmokeExitCode
