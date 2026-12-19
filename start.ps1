$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (!(Test-Path '.env')) {
  $variables = 'MYSQL_ROOT_PASSWORD', 'MYSQL_PASSWORD', 'OPERATOR_PASSWORD', 'AGENT_PASSWORD'
  $lines = foreach ($name in $variables) {
    $bytes = New-Object byte[] 24
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    $rng.Dispose()
    "$name=$([Convert]::ToBase64String($bytes))"
  }
  $lines | Set-Content -Encoding ascii .env
}
docker compose up --build -d --wait
if ($LASTEXITCODE -ne 0) { throw 'Docker Compose failed. Make sure Docker Desktop is running.' }
Write-Host 'Open http://localhost:8080 and sign in as operator using OPERATOR_PASSWORD in .env.'
