# Phase 1 - Start the production server, run smoke tests, and stop it again.

param(
    [string]$BaseUrl = "http://localhost:3000",
    [string]$P2PUrl = "http://localhost:3001",
    [int]$TimeoutSeconds = 20,
    [int]$MaxWaitSeconds = 180
)

$ErrorActionPreference = "Stop"

function Write-Info($message) {
    Write-Host "[production-smoke] $message" -ForegroundColor Cyan
}

function Write-Warn($message) {
    Write-Host "[production-smoke] $message" -ForegroundColor Yellow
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

function Invoke-CompatWebRequest {
    param(
        [Parameter(Mandatory = $true)]
        [hashtable]$Params
    )

    if ((Get-Command Invoke-WebRequest).Parameters.ContainsKey("UseBasicParsing")) {
        $Params["UseBasicParsing"] = $true
    }

    Invoke-WebRequest @Params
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

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Resolve-Path (Join-Path $scriptDir "..")
$startupScript = Resolve-Path (Join-Path $scriptDir "start-production.mjs")
$smokeScript = Resolve-Path (Join-Path $projectRoot "..\installer\scripts\smoke-test.ps1")
$nodePath = (Get-Command node -ErrorAction Stop).Source
$logId = [guid]::NewGuid().ToString("N")
$stdoutLog = Join-Path $env:TEMP "cafeteria-production-$logId.out.log"
$stderrLog = Join-Path $env:TEMP "cafeteria-production-$logId.err.log"

Push-Location $projectRoot
try {
    Write-Info "Starting production server from $startupScript"
    $serverProcess = Start-BackgroundProcess -filePath $nodePath -workingDirectory $projectRoot -argumentList @(
        $startupScript
    ) -stdoutPath $stdoutLog -stderrPath $stderrLog

    try {
        $serverReady = $false
        $deadline = (Get-Date).AddSeconds($MaxWaitSeconds)

        Write-Info "Waiting for the main server to become ready at $BaseUrl"
        while (-not $serverReady -and (Get-Date) -lt $deadline) {
            if ($serverProcess.HasExited) {
                throw "Production server exited early with code $($serverProcess.ExitCode)."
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
            throw "Production server did not respond within $MaxWaitSeconds seconds."
        }

        Write-Info "Main server is responding; running the installer smoke test"
        & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $smokeScript `
            -BaseUrl $BaseUrl `
            -P2PUrl $P2PUrl `
            -TimeoutSeconds $TimeoutSeconds `
            -MaxWaitSeconds $MaxWaitSeconds

        $smokeExitCode = $LASTEXITCODE

        if ($serverProcess.HasExited -and $serverProcess.ExitCode -ne 0) {
            Write-Warn "Production server exited during smoke tests with code $($serverProcess.ExitCode)."
            Show-LogFile "Production stdout" $stdoutLog
            Show-LogFile "Production stderr" $stderrLog
            exit $serverProcess.ExitCode
        }

        if ($smokeExitCode -ne 0) {
            Show-LogFile "Production stdout" $stdoutLog
            Show-LogFile "Production stderr" $stderrLog
        }

        exit $smokeExitCode
    } catch {
        Write-Warn $_.Exception.Message
        Show-LogFile "Production stdout" $stdoutLog
        Show-LogFile "Production stderr" $stderrLog
        exit 1
    } finally {
        if ($serverProcess -and -not $serverProcess.HasExited) {
            Write-Info "Stopping production server after smoke test"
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
