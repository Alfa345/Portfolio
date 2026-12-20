param(
    [string]$Message = "chore: automated sync and deployment"
)

$ErrorActionPreference = "Stop"

Write-Host "Running tests..." -ForegroundColor Cyan
node --test test/analytics.test.mjs
if ($LASTEXITCODE -ne 0) {
    throw "Tests failed."
}

Write-Host "Checking git status..." -ForegroundColor Cyan
git status --short
git add -A

$status = git status --porcelain
if ($status) {
    Write-Host "Committing changes..." -ForegroundColor Cyan
    git commit -m $Message
} else {
    Write-Host "No changes to commit." -ForegroundColor Yellow
}

Write-Host "Pushing to remote..." -ForegroundColor Cyan
git push origin main

Write-Host "Deploying to production..." -ForegroundColor Cyan
npx vercel --prod --yes

Write-Host "Ship completed successfully." -ForegroundColor Green
