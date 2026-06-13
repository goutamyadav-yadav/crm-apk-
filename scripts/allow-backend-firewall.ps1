# Run PowerShell as Administrator, then:
#   cd crm-intefai-apk
#   .\scripts\allow-backend-firewall.ps1
#
# Allows phones on your Wi-Fi to reach the local NestJS backend (port 4000).

$ruleName = 'IntefAI CRM Backend 4000'

$existing = Get-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue
if ($existing) {
  Write-Host "Firewall rule already exists: $ruleName"
} else {
  New-NetFirewallRule `
    -DisplayName $ruleName `
    -Direction Inbound `
    -Action Allow `
    -Protocol TCP `
    -LocalPort 4000 `
    -Profile Private,Domain | Out-Null
  Write-Host "Created firewall rule: $ruleName (TCP 4000 inbound, Private+Domain)"
}

Write-Host ""
Write-Host "Your PC IP (set DEV_LAN_HOST in src/config/env.ts):"
Get-NetIPAddress -AddressFamily IPv4 |
  Where-Object { $_.IPAddress -notlike '127.*' } |
  ForEach-Object { Write-Host "  $($_.IPAddress)" }
