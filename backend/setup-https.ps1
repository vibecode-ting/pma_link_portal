param(
  [string]$LanIp = '',
  [string]$Fqdn = ''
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

if (-not $Fqdn) {
  try {
    $Fqdn = ([System.Net.Dns]::GetHostEntry($LanIp)).HostName
  } catch {
    $Fqdn = $env:COMPUTERNAME
  }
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
$sanDns2 = if ($Fqdn -and $Fqdn -ne 'localhost') { "DNS.2 = $Fqdn" } else { '' }
$cnVal = if ($Fqdn) { $Fqdn } else { $LanIp }

$cnf = @"
[req]
default_bits = 2048
prompt = no
default_md = sha256
req_extensions = v3_req
x509_extensions = v3_req
distinguished_name = dn

[dn]
CN = $cnVal
O = Pouchen Link Portal Backend

[v3_req]
subjectAltName = @alt_names
keyUsage = digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth

[alt_names]
IP.1 = $LanIp
IP.2 = 127.0.0.1
DNS.1 = localhost
$sanDns2
"@
Set-Content -Path $cnfPath -Value $cnf -Encoding Ascii

$keyPath = Join-Path $certsDir 'server.key'
$crtPath = Join-Path $certsDir 'server.crt'
$csrPath = Join-Path $certsDir 'server.csr'

# Generate persistent key + self-signed cert (for GPO Trusted Root deployment)
& $openssl req -x509 -nodes -days 1825 -newkey rsa:2048 `
  -keyout $keyPath -out $crtPath -config $cnfPath -extensions v3_req

# Also generate CSR using the same private key (for signing by POUCHEN-ROOT-CA)
& $openssl req -new -key $keyPath -out $csrPath -config $cnfPath

Write-Host "[OK] Generated cert & CSR for IP=$LanIp FQDN=$Fqdn in $certsDir" -ForegroundColor Green
