$ErrorActionPreference = "Stop"

$network = Get-NetIPConfiguration | Where-Object {
	$_.NetAdapter.Status -eq "Up" -and $_.IPv4DefaultGateway
} | Select-Object -First 1
$ipv4 = $network.IPv4Address.IPAddress | Select-Object -First 1

if (-not $ipv4) {
	throw "No active Wi-Fi/Ethernet IPv4 address found. Connect this PC to the local network and retry."
}

$env:APP_URL = "http://${ipv4}:3100"
Push-Location $PSScriptRoot
try {
	npm.cmd run dev -- -H 0.0.0.0 -p 3100
}
finally {
	Pop-Location
}
