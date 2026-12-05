$ErrorActionPreference = 'Stop'
$taskName = 'PouchenLinkPortalBackend'
$backendDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$nodePath = (Get-Command node -ErrorAction Stop).Source
$userId = if ($env:USERDOMAIN) { "$env:USERDOMAIN\$env:USERNAME" } else { $env:USERNAME }

$registeredTask = $false
try {
  $action = New-ScheduledTaskAction -Execute $nodePath -Argument 'server.js' -WorkingDirectory $backendDir
  $trigger = New-ScheduledTaskTrigger -AtLogOn -User $userId
  $principal = New-ScheduledTaskPrincipal -UserId $userId -LogonType Interactive -RunLevel Limited
  $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit (New-TimeSpan -Days 365)

  Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description 'Auto-starts Pouchen Link Portal optional backend server on PC logon.' -Force | Out-Null
  Start-ScheduledTask -TaskName $taskName
  $registeredTask = $true
  Write-Host "[OK] Scheduled task '$taskName' registered and started for $userId." -ForegroundColor Green
} catch {
  # Fallback without admin privileges: Windows Startup VBS launcher (hidden background) + start now
  $startupDir = [Environment]::GetFolderPath('Startup')
  $vbsPath = Join-Path $startupDir 'PouchenLinkPortalBackend.vbs'
  $vbs = "Set WshShell = CreateObject(""WScript.Shell"")`r`nWshShell.CurrentDirectory = ""$backendDir""`r`nWshShell.Run ""`"`"$nodePath`"`" server.js"", 0, False"
  Set-Content -Path $vbsPath -Value $vbs -Encoding Ascii
  Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = "`"$nodePath`" server.js"; CurrentDirectory = $backendDir } | Out-Null
  Write-Host "[OK] Added Startup launcher '$vbsPath' and started backend server in background." -ForegroundColor Green
}
