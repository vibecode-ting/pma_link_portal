@echo off
setlocal EnableDelayedExpansion
title Pouchen System Gallery - Local Server

pushd "%~dp0" 2>nul || cd /d "%~dp0"

echo ================================================================
echo  Pouchen Myanmar Adidas - Internal System Gallery Local Server
echo ================================================================

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$appDir = [System.IO.Path]::GetFullPath('%~dp0'); " ^
  "Set-Location $appDir; " ^
  "$ports = @(80, 8080, 8081, 8082, 8888, 3000, 5000); " ^
  "$port = $null; " ^
  "foreach ($p in $ports) { " ^
  "  try { " ^
  "    $l = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Any, $p); " ^
  "    $l.Start(); " ^
  "    $l.Stop(); " ^
  "    $port = $p; " ^
  "    break; " ^
  "  } catch { continue } " ^
  "} " ^
  "if (-not $port) { " ^
  "  $l = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Any, 0); " ^
  "  $l.Start(); " ^
  "  $port = $l.LocalEndpoint.Port; " ^
  "  $l.Stop(); " ^
  "} " ^
  "$url = if ($port -eq 80) { 'http://localhost' } else { 'http://localhost:' + $port }; " ^
  "Write-Host ('[OK] Starting local server at ' + $url) -ForegroundColor Green; " ^
  "Write-Host 'Press Ctrl+C to terminate the server.' -ForegroundColor Yellow; " ^
  "Start-Job -ScriptBlock { Start-Sleep -Milliseconds 800; Start-Process $using:url } | Out-Null; " ^
  "if (Get-Command python -ErrorAction SilentlyContinue) { " ^
  "  python -m http.server -d $appDir $port " ^
  "} elseif (Get-Command node -ErrorAction SilentlyContinue) { " ^
  "  npx --yes serve -l $port $appDir " ^
  "} else { " ^
  "  Write-Host 'Neither Python nor Node was found on PATH.' -ForegroundColor Red; " ^
  "  pause " ^
  "}"

popd 2>nul
