param(
  [string]$LanIp = ''
)
$ErrorActionPreference = 'Stop'
$backendDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$certsDir = Join-Path $backendDir 'certs'
if (-not (Test-Path $certsDir)) { New-Item -ItemType Directory -Path $certsDir | Out-Null }

if (-not $LanIp) {
  $detected = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -match '^(172\.(1[6-9]|2[0-9]|3[0-1])\.|10\.|192\.168\.)' -and $_.InterfaceAlias -notmatch 'WSL|vEthernet|Loopback' } |
    Select-Object -First 1 -ExpandProperty IPAddress
  if ($detected) { $LanIp = $detected } else { $LanIp = '127.0.0.1' }
}

$openssl = Get-Command openssl -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source
if (-not $openssl) {
  $gitOpenSsl = Join-Path (Split-Path -Parent (Split-Path -Parent (Get-Command git).Source)) 'usr\bin\openssl.exe'
  if (Test-Path $gitOpenSsl) { $openssl = $gitOpenSsl }
}
if (-not $openssl) {
  throw 'OpenSSL not found. Install Git for Windows or OpenSSL and re-run.'
}

$cnfPath = Join-Path $certsDir 'openssl.cnf'
$cnf = @"
[req]
default_bits = 2048
prompt = no
default_md = sha256
x509_extensions = v3_req
distinguished_name = dn

[dn]
CN = $LanIp
O = Pouchen Link Portal Backend

[v3_req]
subjectAltName = @alt_names
keyUsage = digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth

[alt_names]
IP.1 = $LanIp
IP.2 = 127.0.0.1
DNS.1 = localhost
"@
Set-Content -Path $cnfPath -Value $cnf -Encoding Ascii

$keyPath = Join-Path $certsDir 'server.key'
$crtPath = Join-Path $certsDir 'server.crt'

& $openssl req -x509 -nodes -days 1825 -newkey rsa:2048 `
  -keyout $keyPath -out $crtPath -config $cnfPath -extensions v3_req

Write-Host "[OK] Generated TLS cert for $LanIp in $certsDir" -ForegroundColor Green
