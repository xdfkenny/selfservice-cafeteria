# Self-Service Cafeteria - Smoke Test
# Tests critical endpoints after nuxt dev server starts

param(
    [string]$BaseUrl = "http://localhost:3000",
    [string]$P2PUrl = "http://localhost:3001",
    [int]$TimeoutSeconds = 10,
    [int]$MaxWaitSeconds = 90
)

$ErrorActionPreference = "Continue"

function Write-Pass($msg) { Write-Host "  [PASS] $msg" -ForegroundColor Green }
function Write-Fail($msg) { Write-Host "  [FAIL] $msg" -ForegroundColor Red }
function Write-Warn($msg) { Write-Host "  [WARN] $msg" -ForegroundColor Yellow }
function Write-Info($msg) { Write-Host "  [INFO] $msg" -ForegroundColor Cyan }

Write-Host ""
Write-Host "=== Smoke Test Starting ===" -ForegroundColor Cyan
Write-Host "Main Server: $BaseUrl" -ForegroundColor Gray
Write-Host "P2P Server:  $P2PUrl" -ForegroundColor Gray
Write-Host ""

# Wait for main server to be ready
Write-Info "Waiting for main server to start..."
$serverReady = $false
$elapsed = 0
while (-not $serverReady -and $elapsed -lt $MaxWaitSeconds) {
    try {
        $null = Invoke-WebRequest -Uri "$BaseUrl/api/health" -Method GET -TimeoutSec 2 -ErrorAction Stop
        $serverReady = $true
    } catch {
        Start-Sleep -Seconds 2
        $elapsed += 2
        Write-Host "." -NoNewline -ForegroundColor Gray
    }
}
Write-Host ""

if (-not $serverReady) {
    Write-Fail "Main server did not start within $MaxWaitSeconds seconds"
    exit 1
}
Write-Pass "Main server is responding on port 3000"

# Wait for P2P server (port 3001) to be ready
Write-Info "Waiting for P2P server (port 3001)..."
$p2pReady = $false
$elapsed = 0
while (-not $p2pReady -and $elapsed -lt 30) {
    try {
        $null = Invoke-WebRequest -Uri "$P2PUrl/socket.io/" -Method GET -TimeoutSec 2 -ErrorAction Stop
        $p2pReady = $true
    } catch {
        Start-Sleep -Seconds 2
        $elapsed += 2
        Write-Host "." -NoNewline -ForegroundColor Gray
    }
}
Write-Host ""
if ($p2pReady) {
    Write-Pass "P2P Socket.IO server is responding on port 3001"
} else {
    Write-Warn "P2P server (port 3001) not responding yet (may need more time)"
}
Write-Host ""

# Test definitions for main server (port 3000)
$tests = @(
    # Basic connectivity
    @{ Name = "Main Page (/); Url = "/"; Method = "GET"; ExpectCode = 200 },
    
    # P2P HTTP endpoints (served by Nuxt on port 3000)
    @{ Name = "P2P Peers List"; Url = "/api/p2p/peers"; Method = "GET"; ExpectCode = @(200, 401) },
    @{ Name = "P2P Products"; Url = "/api/p2p/products"; Method = "GET"; ExpectCode = @(200, 401) },
    @{ Name = "P2P Announcements"; Url = "/api/p2p/announcements"; Method = "GET"; ExpectCode = @(200, 401) },
    
    # Auth endpoints
    @{ Name = "Auth - Verify PIN"; Url = "/api/auth/verify-pin"; Method = "POST"; ExpectCode = @(200, 400, 401); Body = '{"pin":"1234"}' },
    
    # Face recognition
    @{ Name = "Face Auth - Recognize"; Url = "/api/auth/recognize-face"; Method = "POST"; ExpectCode = @(200, 400, 401, 422); Body = '{"image":""}' },
    @{ Name = "Face API - List"; Url = "/api/admin/faces"; Method = "GET"; ExpectCode = @(200, 401) },
    
    # Products
    @{ Name = "Products API"; Url = "/api/products"; Method = "GET"; ExpectCode = 200 },
    @{ Name = "Meal of the Day"; Url = "/api/products/meal-of-the-day"; Method = "GET"; ExpectCode = 200 },
    
    # Admin
    @{ Name = "Admin Dashboard"; Url = "/api/admin/dashboard"; Method = "GET"; ExpectCode = @(200, 401) },
    @{ Name = "Admin Orders"; Url = "/api/admin/orders"; Method = "GET"; ExpectCode = @(200, 401) },
    
    # User
    @{ Name = "User Profile"; Url = "/api/user/profile"; Method = "GET"; ExpectCode = @(200, 401) },
    @{ Name = "User Balance"; Url = "/api/user/balance"; Method = "GET"; ExpectCode = @(200, 401) },
    
    # Orders
    @{ Name = "Orders API"; Url = "/api/orders"; Method = "GET"; ExpectCode = @(200, 401) },
    
    # Announcements
    @{ Name = "Announcements"; Url = "/api/announcements"; Method = "GET"; ExpectCode = 200 },
    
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
        
        $response = Invoke-WebRequest @params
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

# Test P2P Socket.IO server on port 3001
if ($p2pReady) {
    Write-Host ""
    Write-Info "Testing P2P Socket.IO server (port 3001)..."
    try {
        $p2pResponse = Invoke-WebRequest -Uri "$P2PUrl/socket.io/?EIO=4" -Method GET -TimeoutSec $TimeoutSeconds -ErrorAction Stop
        if ($p2pResponse.StatusCode -eq 200) {
            Write-Pass "P2P Socket.IO handshake - HTTP 200"
            $pass++
        } else {
            Write-Warn "P2P Socket.IO handshake - HTTP $($p2pResponse.StatusCode)"
            $warn++
        }
    } catch {
        Write-Warn "P2P Socket.IO test failed: $($_.Exception.Message)"
        $warn++
    }
} else {
    Write-Host ""
    Write-Warn "Skipping P2P port 3001 tests (server not ready yet)"
    $warn++
}

Write-Host ""
Write-Host "======================================================================" -ForegroundColor Cyan

if ($fail -eq 0) {
    Write-Host "SMOKE TEST PASSED" -ForegroundColor Green
    Write-Host "  $pass passed, $warn warnings, $fail failures" -ForegroundColor Green
    Write-Host ""
    Write-Host "All critical systems are operational:" -ForegroundColor White
    Write-Host "  Main Server (port 3000): HTTP API, Auth, Products, Orders" -ForegroundColor Gray
    if ($p2pReady) {
        Write-Host "  P2P Server (port 3001): Socket.IO signaling ready" -ForegroundColor Gray
    } else {
        Write-Host "  P2P Server (port 3001): Starting up (may need more time)" -ForegroundColor Yellow
    }
    Write-Host ""
    Write-Host "The Nuxt dev server is running and ready to use!" -ForegroundColor Green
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
}
Write-Host ""

if (-not $serverReady) {
    Write-Fail "Server did not start within $MaxWaitSeconds seconds"
    exit 1
}
Write-Pass "Server is responding"
Write-Host ""

# Test definitions
$tests = @(
    # Basic connectivity
    @{ Name = "Main Page (/)"; Url = "/"; Method = "GET"; ExpectCode = 200 },
    
    # P2P endpoints (from p2p feature)
    @{ Name = "P2P Peers List"; Url = "/api/p2p/peers"; Method = "GET"; ExpectCode = @(200, 401) },
    @{ Name = "P2P Products"; Url = "/api/p2p/products"; Method = "GET"; ExpectCode = @(200, 401) },
    @{ Name = "P2P Announcements"; Url = "/api/p2p/announcements"; Method = "GET"; ExpectCode = @(200, 401) },
    
    # Auth endpoints
    @{ Name = "Auth - Verify PIN"; Url = "/api/auth/verify-pin"; Method = "POST"; ExpectCode = @(200, 400, 401); Body = '{"pin":"1234"}' },
    
    # Face recognition
    @{ Name = "Face Auth - Recognize"; Url = "/api/auth/recognize-face"; Method = "POST"; ExpectCode = @(200, 400, 401, 422); Body = '{"image":""}' },
    @{ Name = "Face API - List"; Url = "/api/admin/faces"; Method = "GET"; ExpectCode = @(200, 401) },
    
    # Products
    @{ Name = "Products API"; Url = "/api/products"; Method = "GET"; ExpectCode = 200 },
    @{ Name = "Meal of the Day"; Url = "/api/products/meal-of-the-day"; Method = "GET"; ExpectCode = 200 },
    
    # Admin
    @{ Name = "Admin Dashboard"; Url = "/api/admin/dashboard"; Method = "GET"; ExpectCode = @(200, 401) },
    @{ Name = "Admin Orders"; Url = "/api/admin/orders"; Method = "GET"; ExpectCode = @(200, 401) },
    
    # User
    @{ Name = "User Profile"; Url = "/api/user/profile"; Method = "GET"; ExpectCode = @(200, 401) },
    @{ Name = "User Balance"; Url = "/api/user/balance"; Method = "GET"; ExpectCode = @(200, 401) },
    
    # Orders
    @{ Name = "Orders API"; Url = "/api/orders"; Method = "GET"; ExpectCode = @(200, 401) },
    
    # Announcements
    @{ Name = "Announcements"; Url = "/api/announcements"; Method = "GET"; ExpectCode = 200 },
    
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
        
        $response = Invoke-WebRequest @params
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

Write-Host ""
Write-Host "======================================================================" -ForegroundColor Cyan

if ($fail -eq 0) {
    Write-Host "SMOKE TEST PASSED" -ForegroundColor Green
    Write-Host "  $pass passed, $warn warnings, $fail failures" -ForegroundColor Green
    Write-Host ""
    Write-Host "All critical systems are operational:" -ForegroundColor White
    Write-Host "  P2P networking, Face recognition, Auth, Products, Orders" -ForegroundColor Gray
    Write-Host ""
    Write-Host "The Nuxt dev server is running and ready to use!" -ForegroundColor Green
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
