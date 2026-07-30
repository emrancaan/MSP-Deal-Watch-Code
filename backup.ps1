$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$folder = "backup-$stamp"
New-Item -ItemType Directory -Path $folder | Out-Null
Copy-Item *.gs,appsscript.json,.clasp.json -Destination $folder -ErrorAction SilentlyContinue
Write-Host "Backup created: $folder"
