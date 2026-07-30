$ErrorActionPreference = "Stop"

Write-Host "MSP Deal Watch — Unified Sprints 4, 5 and 6" -ForegroundColor Cyan

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    throw "npm was not found. Install Node.js first."
}

if (-not (Get-Command clasp -ErrorAction SilentlyContinue)) {
    Write-Host "Installing clasp globally..."
    npm install -g @google/clasp
}

Write-Host "Validating project..."
npm run validate

Write-Host "Deploying project..."
npm run deploy

Write-Host ""
Write-Host "Deployment completed." -ForegroundColor Green
Write-Host "Open Apps Script and run: installSprints456"
Write-Host "Then run: createStandardInvestmentMemoTemplate"
