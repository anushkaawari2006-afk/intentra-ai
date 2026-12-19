@echo off
cd /d "%~dp0.."
docker info >nul 2>&1 || (echo Start Docker Desktop and wait for the engine, then try again. & pause & exit /b 1)
if not exist compose.yaml (echo Put the bytecart folder inside your Intentra project. & pause & exit /b 1)
if not exist .env (echo Start your existing Intentra project first to create .env. & pause & exit /b 1)
if not exist bytecart\.pair mkdir bytecart\.pair
if not exist bytecart\.pair\.env (
    powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $b=New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); $v=[BitConverter]::ToString($b).Replace('-','').ToLowerInvariant(); [IO.File]::WriteAllText([IO.Path]::GetFullPath('bytecart\.pair\.env'),'BYTECART_PAIR='+$v,[Text.Encoding]::ASCII)"
    if errorlevel 1 (pause & exit /b 1)
)
docker compose -f compose.yaml -f bytecart/store.yaml up -d --build firewall bytecart || (pause & exit /b 1)
set "DASHPORT=18080"
for /f "tokens=2 delims=:" %%P in ('docker compose -f compose.yaml -f bytecart/store.yaml port firewall 8080') do set "DASHPORT=%%P"
echo Waiting for Intentra and ByteCart...
powershell.exe -NoProfile -Command "foreach($i in 1..60){try{$r=Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:18181/' -TimeoutSec 2; $j=Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:%DASHPORT%/' -TimeoutSec 2}catch{if($_.Exception.Response -and [int]$_.Exception.Response.StatusCode -eq 401 -and $r.StatusCode -eq 200){exit 0}}; if($j.StatusCode -eq 200){exit 0}; Start-Sleep 1}; exit 1"
if errorlevel 1 echo If startup is slow, click Reload catalog once the firewall is ready. For custom ports use your usual dashboard address.
start "" "http://localhost:18181"
start "" "http://localhost:%DASHPORT%"
pause
