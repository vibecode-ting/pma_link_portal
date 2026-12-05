<#
.SYNOPSIS
  Installs backend\certs\server.crt into Trusted Root Certification Authorities (LocalMachine\Root).
  Run as Administrator (or deploy via Domain GPO Startup Script / SCCM) so all factory PCs trust
  https://172.23.86.119:3847 without browser warnings.
#>
param(
  [string]$CertPath = (Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) 'certs\server.crt')
)
$ErrorActionPreference = 'Stop'
if (-not (Test-Path $CertPath)) {
  throw "Certificate not found: $CertPath"
}
certutil.exe -addstore -f Root $CertPath
Write-Host "[OK] Imported $CertPath into LocalMachine\Root." -ForegroundColor Green
