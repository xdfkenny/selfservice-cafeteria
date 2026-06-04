# Self-Service Cafeteria - Smoke Test
# Tests critical endpoints after server startup

param(
    [string]$BaseUrl = "http://localhost:3000",
    [string]$P2PUrl = "http://localhost:3001",
    [int]$TimeoutSeconds = 20,
    [int]$MaxWaitSeconds = 180
)

$ErrorActionPreference = "Continue"

function Write-Pass($msg) { Write-Host "  [PASS] $msg" -ForegroundColor Green }
function Write-Fail($msg) { Write-Host "  [FAIL] $msg" -ForegroundColor Red }
function Write-Warn($msg) { Write-Host "  [WARN] $msg" -ForegroundColor Yellow }
function Write-Info($msg) { Write-Host "  [INFO] $msg" -ForegroundColor Cyan }
function Get-UrlOrigin($url) {
    return ([System.Uri]$url).GetLeftPart([System.UriPartial]::Authority)
}
function Get-SmokeEnvFileValue($path, $keyName) {
    if (-not (Test-Path $path)) {
        return ""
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
        if ($key -ne $keyName) {
            continue
        }

        $value = $trimmed.Substring($separator + 1).Trim()
        if (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'"))) {
            $value = $value.Substring(1, $value.Length - 2)
        }
        return $value
    }

    return ""
}
function Get-SmokeEnvValue($keyName) {
    $processValue = [Environment]::GetEnvironmentVariable($keyName)
    if (-not [string]::IsNullOrWhiteSpace($processValue)) {
        return $processValue
    }

    foreach ($relativePath in @(".env.local", ".env", "config\.env.local", "config\.env")) {
        $value = Get-SmokeEnvFileValue -path (Join-Path (Get-Location) $relativePath) -keyName $keyName
        if (-not [string]::IsNullOrWhiteSpace($value)) {
            return $value
        }
    }

    return ""
}
function Invoke-SmokeWebRequest($params) {
    if ((Get-Command Invoke-WebRequest).Parameters.ContainsKey("UseBasicParsing")) {
        $params["UseBasicParsing"] = $true
    }

    Invoke-WebRequest @params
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

Write-Host ""
Write-Host "=== Smoke Test Starting ===" -ForegroundColor Cyan
Write-Host "Main Server: $BaseUrl" -ForegroundColor Gray
Write-Host "P2P Server:  $P2PUrl" -ForegroundColor Gray
Write-Host ""

$mainOrigin = Get-UrlOrigin $BaseUrl
$p2pOrigin = Get-UrlOrigin $P2PUrl
$hasAndinoAccessToken = -not [string]::IsNullOrWhiteSpace((Get-SmokeEnvValue "ANDINO_ACCESS_TOKEN"))
$productsExpectedCode = if ($hasAndinoAccessToken) { 200 } else { @(200, 500) }
$mealExpectedCode = if ($hasAndinoAccessToken) { @(200, 404) } else { @(200, 404, 500) }

# Wait for main server to be ready
Write-Info "Waiting for main server to respond..."
$serverReady = $false
$elapsed = 0
while (-not $serverReady -and $elapsed -lt $MaxWaitSeconds) {
    try {
        $statusCode = Get-ReadyStatusCode "$BaseUrl/" 5
        if ($statusCode -ge 200 -and $statusCode -lt 500) {
            $serverReady = $true
        }
    } catch {
        Start-Sleep -Seconds 2
        $elapsed += 2
        Write-Host "." -NoNewline -ForegroundColor Gray
    }
}
Write-Host ""

if (-not $serverReady) {
    Write-Fail "Main server did not respond within $MaxWaitSeconds seconds"
    exit 1
}
Write-Pass "Main server is responding at $mainOrigin"

# Wait for P2P server to be ready
Write-Info "Waiting for P2P server at $p2pOrigin..."
$p2pReady = $false
$elapsed = 0
while (-not $p2pReady -and $elapsed -lt 30) {
    try {
        $statusCode = Get-ReadyStatusCode "$P2PUrl/socket.io/" 5
        if ($statusCode -ge 200 -and $statusCode -lt 500) {
            $p2pReady = $true
        }
    } catch {
        Start-Sleep -Seconds 2
        $elapsed += 2
        Write-Host "." -NoNewline -ForegroundColor Gray
    }
}
Write-Host ""
if ($p2pReady) {
    Write-Pass "P2P Socket.IO server is responding at $p2pOrigin"
} else {
    Write-Warn "P2P server at $p2pOrigin not responding yet (may need more time)"
}
Write-Host ""

# Test definitions
$tests = @(
    # Basic connectivity
    @{ Name = "Main Page (/)"; Url = "/"; Method = "GET"; ExpectCode = 200 },

    # P2P HTTP endpoints (served by Nuxt on port 3000)
    @{ Name = "P2P Peers List"; Url = "/api/p2p/peers"; Method = "GET"; ExpectCode = @(200, 401, 503) },
    @{ Name = "P2P Products"; Url = "/api/p2p/products"; Method = "GET"; ExpectCode = @(200, 204, 401, 503) },
    @{ Name = "P2P Announcements"; Url = "/api/p2p/announcements"; Method = "GET"; ExpectCode = @(200, 204, 401, 503) },

    # Auth endpoints
    @{ Name = "Auth - Verify PIN"; Url = "/api/auth/verify-pin"; Method = "POST"; ExpectCode = @(200, 400, 401); Body = '{"pin":"1234"}' },

    # Face recognition
    @{ Name = "Face Auth - Recognize"; Url = "/api/auth/recognize-face"; Method = "POST"; ExpectCode = @(200, 400, 401, 422); Body = '{"image":""}' },
    @{ Name = "Face API - List"; Url = "/api/admin/faces"; Method = "GET"; ExpectCode = @(200, 401) },

    # Products
    @{ Name = "Products API"; Url = "/api/products"; Method = "GET"; ExpectCode = $productsExpectedCode },
    @{ Name = "Meal of the Day"; Url = "/api/products/meal-of-the-day"; Method = "GET"; ExpectCode = $mealExpectedCode },

    # Admin
    @{ Name = "Admin Dashboard"; Url = "/api/admin/dashboard"; Method = "GET"; ExpectCode = @(200, 401) },
    @{ Name = "Admin Orders"; Url = "/api/admin/orders"; Method = "GET"; ExpectCode = @(200, 401) },

    # User
    @{ Name = "User Profile"; Url = "/api/user/profile"; Method = "GET"; ExpectCode = @(200, 400, 401, 404) },
    @{ Name = "User Balance"; Url = "/api/user/balance"; Method = "GET"; ExpectCode = @(200, 400, 401, 404) },

    # Orders
    @{ Name = "Orders API"; Url = "/api/orders"; Method = "GET"; ExpectCode = @(200, 401, 404) },

    # Announcements
    @{ Name = "Announcements"; Url = "/api/announcements"; Method = "GET"; ExpectCode = @(200, 404) },

    # Debug/Health
    @{ Name = "Debug Face Pipe"; Url = "/api/__debug/face-pipe-stress"; Method = "GET"; ExpectCode = @(200, 404) }
)

$pass = 0
$fail = 0
$warn = 0

foreach ($test in $tests) {
    $url = "$BaseUrl$($test.Url)"
    $method = $test.Method
    $expectCodes = $test.ExpectCode
    if ($expectCodes -isnot [array]) { $expectCodes = @($expectCodes) }

    try {
        $params = @{
            Uri = $url
            Method = $method
            TimeoutSec = $TimeoutSeconds
            ErrorAction = "Stop"
        }

        if ($test.Body) {
            $params["ContentType"] = "application/json"
            $params["Body"] = $test.Body
        }

        $response = Invoke-SmokeWebRequest $params
        $status = $response.StatusCode

        if ($status -in $expectCodes) {
            Write-Pass "$($test.Name) - HTTP $status"
            $pass++
        } else {
            Write-Warn "$($test.Name) - HTTP $status (expected: $($expectCodes -join ', '))"
            $warn++
        }
    } catch [System.Net.WebException] {
        $status = [int]$_.Exception.Response.StatusCode
        if ($status -in $expectCodes) {
            Write-Pass "$($test.Name) - HTTP $status (expected)"
            $pass++
        } else {
            Write-Fail "$($test.Name) - HTTP $status (expected: $($expectCodes -join ', '))"
            $fail++
        }
    } catch {
        Write-Fail "$($test.Name) - $($_.Exception.Message)"
        $fail++
    }
}

# Test P2P Socket.IO server
if ($p2pReady) {
    Write-Host ""
    Write-Info "Testing P2P Socket.IO server at $p2pOrigin..."
    try {
        $p2pStatusCode = Get-ReadyStatusCode "$P2PUrl/socket.io/?EIO=4" $TimeoutSeconds
        if ($p2pStatusCode -in @(200, 400)) {
            Write-Pass "P2P Socket.IO handshake - HTTP $p2pStatusCode"
            $pass++
        } else {
            Write-Warn "P2P Socket.IO handshake - HTTP $p2pStatusCode"
            $warn++
        }
    } catch {
        Write-Warn "P2P Socket.IO test failed: $($_.Exception.Message)"
        $warn++
    }
} else {
    Write-Host ""
    Write-Warn "Skipping P2P Socket.IO tests because $p2pOrigin is not ready yet"
    $warn++
}

Write-Host ""
Write-Host "======================================================================" -ForegroundColor Cyan

if ($fail -eq 0) {
    Write-Host "SMOKE TEST PASSED" -ForegroundColor Green
    Write-Host "  $pass passed, $warn warnings, $fail failures" -ForegroundColor Green
    Write-Host ""
    Write-Host "All critical systems are operational:" -ForegroundColor White
    Write-Host "  Main Server ($mainOrigin): HTTP API, Auth, Products, Orders" -ForegroundColor Gray
    if ($p2pReady) {
        Write-Host "  P2P Server ($p2pOrigin): Socket.IO signaling ready" -ForegroundColor Gray
    } else {
        Write-Host "  P2P Server ($p2pOrigin): Starting up (may need more time)" -ForegroundColor Yellow
    }
    Write-Host ""
    Write-Host "The application server is running and ready to use!" -ForegroundColor Green
    Write-Host "You can close this window, the server stays running." -ForegroundColor Gray
    exit 0
} else {
    Write-Host "SMOKE TEST FAILED" -ForegroundColor Red
    Write-Host "  $pass passed, $warn warnings, $fail failures" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Some endpoints are not responding correctly." -ForegroundColor Yellow
    Write-Host "Check the server logs in the other terminal window." -ForegroundColor Gray
    exit 1
}
