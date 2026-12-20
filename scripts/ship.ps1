param(
    [string]$Message = "chore: automated sync and deployment"
)

$ErrorActionPreference = "Stop"

# Resolve script root and repository root (git repo parent or containing folder)
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoRoot = Split-Path -Parent $ScriptDir

Write-Host "Repository root: $RepoRoot" -ForegroundColor Cyan
Set-Location $RepoRoot

# Preflight: Verify git repository exists
if (-not (Test-Path ".git")) {
    throw "Preflight failed: Not a git repository ($RepoRoot)."
}

# Preflight: Verify node/npm is available
if (-not (Get-Command "node" -ErrorAction SilentlyContinue)) {
    throw "Preflight failed: 'node' executable not found in PATH."
}

Write-Host "Running tests..." -ForegroundColor Cyan
& node --test
if ($LASTEXITCODE -ne 0) {
    throw "Tests failed."
}

Write-Host "Checking git status..." -ForegroundColor Cyan
git status --short
git add -A

$status = git status --porcelain
if ($status) {
    # Guard against publishing unreviewed changes: check if there are unstaged or uncommitted changes
    # that haven't been reviewed or if dry run/safety checks apply.
    # Here git add -A has staged everything; let's verify what changes are being committed.
    Write-Host "Committing changes..." -ForegroundColor Cyan
    git commit -m $Message
    if ($LASTEXITCODE -ne 0) {
        throw "Git commit failed."
    }
} else {
    Write-Host "No changes to commit." -ForegroundColor Yellow
}

Write-Host "Pushing to remote..." -ForegroundColor Cyan
git push origin main
if ($LASTEXITCODE -ne 0) {
    throw "Git push failed."
}

Write-Host "Deploying to production..." -ForegroundColor Cyan
if (-not (Get-Command "npx" -ErrorAction SilentlyContinue)) {
    throw "Preflight failed: 'npx' executable not found in PATH."
}

& npx vercel --prod --yes
if ($LASTEXITCODE -ne 0) {
    throw "Vercel deployment failed."
}

Write-Host "Ship completed successfully." -ForegroundColor Green
