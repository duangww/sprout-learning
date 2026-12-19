# Register a per-user logon task that keeps the local server running.
# Task action: node scripts\watchdog.mjs (watchdog restarts the server on crash).
# Task Scheduler also retries the watchdog itself every minute if it disappears.
# Run:  powershell -NoProfile -ExecutionPolicy Bypass -File scripts\install-task.ps1
$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$node = (Get-Command node).Source
$taskName = 'MathPractice Server'
$user = "$env:USERDOMAIN\$env:USERNAME"

$action = New-ScheduledTaskAction -Execute $node -Argument '"scripts\watchdog.mjs"' -WorkingDirectory $root
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$settings = New-ScheduledTaskSettingsSet `
  -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries `
  -StartWhenAvailable `
  -RestartCount 999 `
  -RestartInterval (New-TimeSpan -Minutes 1) `
  -ExecutionTimeLimit (New-TimeSpan -Seconds 0)
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $taskName `
  -Action $action -Trigger $trigger -Settings $settings -Principal $principal `
  -Description 'Math practice local server: node + sqlite, watchdog restart, logs in logs/' `
  -Force | Out-Null

Write-Output 'task registered'
Get-ScheduledTask -TaskName $taskName | Select-Object TaskName, State | Format-List
