# StudentGo.be — One-Command Local Launcher (Spring Boot x2 + React Vite)
# Reads `.env` from the repository root (zero hardcoded credentials).

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$envFile = Join-Path $root '.env'

if (Test-Path -LiteralPath $envFile) {
  Get-Content -LiteralPath $envFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith('#') -and $line.Contains('=')) {
      $idx = $line.IndexOf('=')
      $key = $line.Substring(0, $idx).Trim()
      $val = $line.Substring($idx + 1).Trim()
      [System.Environment]::SetEnvironmentVariable($key, $val, 'Process')
    }
  }
} else {
  Write-Warning 'No .env file found. Copy .env.example to .env first.'
}

$env:AUTH_DB_USER = $env:DB_USER
$env:AUTH_DB_PASS = $env:DB_PASS
$env:JOBS_DB_USER = $env:DB_USER
$env:JOBS_DB_PASS = $env:DB_PASS

Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\services\auth-service'; .\mvnw.cmd spring-boot:run"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\services\jobs-service'; .\mvnw.cmd spring-boot:run"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\frontend'; npm.cmd run dev"

Write-Output 'Launching auth-service (:8091), jobs-service (:8092), and React frontend (http://localhost:5173)...'
