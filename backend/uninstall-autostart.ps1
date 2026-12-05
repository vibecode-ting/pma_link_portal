$taskName = 'PouchenLinkPortalBackend'
if (Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue) {
  Stop-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
  Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
  Write-Host "[OK] Removed scheduled task '$taskName'." -ForegroundColor Yellow
}
$vbsPath = Join-Path ([Environment]::GetFolderPath('Startup')) 'PouchenLinkPortalBackend.vbs'
if (Test-Path $vbsPath) {
  Remove-Item $vbsPath -Force
  Write-Host "[OK] Removed Startup launcher '$vbsPath'." -ForegroundColor Yellow
}
