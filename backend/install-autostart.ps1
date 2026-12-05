$ErrorActionPreference = 'Stop'
$taskName = 'PouchenLinkPortalBackend'
$backendDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$nodePath = (Get-Command node -ErrorAction Stop).Source

$action = New-ScheduledTaskAction -Execute $nodePath -Argument 'server.js' -WorkingDirectory $backendDir
$trigger = New-ScheduledTaskTrigger -AtLogOn
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit (New-TimeSpan -Days 365)

Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -Description 'Auto-starts Pouchen Link Portal optional backend server on PC startup/logon.' -Force | Out-Null
Start-ScheduledTask -TaskName $taskName

Write-Host "[OK] Scheduled task '$taskName' registered and started." -ForegroundColor Green
