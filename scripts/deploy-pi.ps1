<#
.SYNOPSIS
  One-command build & deploy script for Learnify to Raspberry Pi Docker.
#>
param(
  [string]$PiHost = "ubuntu@192.168.100.184",
  [string]$ContainerName = "vps-035f2226-learnify",
  [string]$ImageName = "custom-vps-035f2226-learnify:latest",
  [int]$HostPort = 16594
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$TarFile = Join-Path $env:TEMP "learnify-src.tar.gz"

Write-Host "[1/4] Packaging Learnify source..." -ForegroundColor Cyan
Push-Location $ProjectRoot
try {
  tar --exclude="node_modules" --exclude=".next" --exclude=".git" -czf $TarFile .
} finally {
  Pop-Location
}

Write-Host "[2/4] Uploading archive to $PiHost..." -ForegroundColor Cyan
scp -o BatchMode=yes $TarFile "${PiHost}:/tmp/learnify-src.tar.gz"
Remove-Item $TarFile -Force

Write-Host "[3/4] Building Docker image and restarting $ContainerName..." -ForegroundColor Cyan
$RemoteCmd = @"
rm -rf /tmp/learnify-build && mkdir -p /tmp/learnify-build && \
tar -xzf /tmp/learnify-src.tar.gz -C /tmp/learnify-build && \
rm -f /tmp/learnify-src.tar.gz && \
docker build --network=host -t $ImageName /tmp/learnify-build && \
docker inspect $ContainerName --format '{{range .Config.Env}}{{println .}}{{end}}' | sed 's/host\.docker\.internal:14163/db-035f2226-learnify:5432/g' > /tmp/learnify.env && \
docker rm -f $ContainerName || true && \
docker run -d --name $ContainerName --restart unless-stopped --network minivps-network --add-host=host.docker.internal:host-gateway --env-file /tmp/learnify.env -p ${HostPort}:3000 $ImageName && \
rm -rf /tmp/learnify-build /tmp/learnify.env
"@
ssh -o BatchMode=yes $PiHost $RemoteCmd

Write-Host "[4/4] Verifying live endpoints..." -ForegroundColor Cyan
ssh -o BatchMode=yes $PiHost "sleep 3 && curl -s -o /dev/null -w 'HTTP_ROOT:%{http_code}\n' http://127.0.0.1:${HostPort}/ && curl -s -o /dev/null -w 'HTTP_LEADERBOARD:%{http_code}\n' http://127.0.0.1:${HostPort}/leaderboard"
