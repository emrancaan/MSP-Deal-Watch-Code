$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupRoot = Join-Path $projectRoot "backups"
$destination = Join-Path $backupRoot $timestamp

New-Item -ItemType Directory -Force -Path $destination | Out-Null

Get-ChildItem -Path $projectRoot -File | Where-Object {
    $_.Extension -eq ".gs" -or
    $_.Name -eq "appsscript.json" -or
    $_.Name -eq ".clasp.json" -or
    $_.Name -eq "package.json"
} | Copy-Item -Destination $destination

Write-Host "Backup created: $destination"
