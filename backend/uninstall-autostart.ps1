$taskName = 'PouchenLinkPortalBackend'
if (Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue) {
  Stop-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
  Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
  Write-Host "[OK] Removed scheduled task '$taskName'." -ForegroundColor Yellow
} else {
  Write-Host "[INFO] Scheduled task '$taskName' was not found."
}
