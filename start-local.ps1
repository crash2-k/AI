$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$runtime = Join-Path $root '.runtime'
$mongoData = Join-Path $runtime 'mongo-data'
$mongoLog = Join-Path $runtime 'mongod.log'
$backend = Join-Path $root 'backend'
$frontend = Join-Path $root 'frontend'
$apiLog = Join-Path $runtime 'api.log'
$apiErrorLog = Join-Path $runtime 'api-error.log'
$webLog = Join-Path $runtime 'web.log'
$webErrorLog = Join-Path $runtime 'web-error.log'

if (-not (Test-Path -LiteralPath (Join-Path $backend '.env'))) {
    throw 'backend/.env is missing. Copy backend/.env.example and set JWT_SECRET first.'
}
New-Item -ItemType Directory -Force -Path $runtime, $mongoData | Out-Null

if (-not (Test-NetConnection 127.0.0.1 -Port 27017 -InformationLevel Quiet -WarningAction SilentlyContinue)) {
    $mongo = 'C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe'
    if (-not (Test-Path -LiteralPath $mongo)) { $mongo = 'C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe' }
    if (-not (Test-Path -LiteralPath $mongo)) { throw 'MongoDB was not found. Install MongoDB Community Server or start an existing local MongoDB instance.' }
    $mongoArgs = "--dbpath `"$mongoData`" --bind_ip 127.0.0.1 --port 27017 --logpath `"$mongoLog`" --logappend"
    Start-Process -FilePath $mongo -ArgumentList $mongoArgs -WindowStyle Hidden | Out-Null
    $mongoReady = $false
    for ($i = 0; $i -lt 20; $i++) {
        Start-Sleep -Seconds 2
        if (Test-NetConnection 127.0.0.1 -Port 27017 -InformationLevel Quiet -WarningAction SilentlyContinue) { $mongoReady = $true; break }
    }
    if (-not $mongoReady) { throw "MongoDB did not become ready. See $mongoLog" }
}

Push-Location $root
try {
    npm run seed
    if ($LASTEXITCODE -ne 0) { throw 'Database seeding failed.' }
} finally { Pop-Location }

$node = (Get-Command node.exe).Source
$apiReady = $false
try {
    $health = Invoke-RestMethod 'http://127.0.0.1:4000/api/v1/health' -TimeoutSec 2
    $apiReady = $health.status -eq 'ok'
} catch { }
if (-not $apiReady) {
    Start-Process -FilePath $node -ArgumentList 'server.js' -WorkingDirectory $backend -WindowStyle Hidden -RedirectStandardOutput $apiLog -RedirectStandardError $apiErrorLog | Out-Null
}

$webReady = $false
try { $webReady = (Invoke-WebRequest 'http://127.0.0.1:5174' -TimeoutSec 2).StatusCode -eq 200 } catch { }
if (-not $webReady) {
    $npm = (Get-Command npm.cmd).Source
    Start-Process -FilePath $npm -ArgumentList 'run dev' -WorkingDirectory $frontend -WindowStyle Hidden -RedirectStandardOutput $webLog -RedirectStandardError $webErrorLog | Out-Null
}

$ready = $false
for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Seconds 2
    try {
        $health = Invoke-RestMethod 'http://127.0.0.1:4000/api/v1/health' -TimeoutSec 2
        $webStatus = (Invoke-WebRequest 'http://127.0.0.1:5174' -TimeoutSec 2).StatusCode
        if ($health.status -eq 'ok' -and $webStatus -eq 200) { $ready = $true; break }
    } catch { }
}
if (-not $ready) { throw "MarketPulse did not finish starting. Check logs in $runtime" }

Write-Host 'MarketPulse is ready:'
Write-Host '  Workspace: http://127.0.0.1:5174'
Write-Host '  ERP demo:  http://127.0.0.1:5174/demo'
Write-Host '  API:       http://127.0.0.1:4000/api/v1/health'
Write-Host '  Admin:     admin@marketpulse.local'
Write-Host '  Password:  use the SEED_ADMIN_PASSWORD value in backend/.env'

