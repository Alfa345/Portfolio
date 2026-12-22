param(
    [string]$Message = 'chore: automated sync and deployment',
    [switch]$StagePublic,
    [switch]$DryRun
)
$ErrorActionPreference = 'Stop'

function Require-App([string]$Name) {
    $app = Get-Command $Name -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $app) { throw "Required CLI not found: $Name" }
    return $app.Source
}

function Invoke-Checked([string]$Exe, [string[]]$Argv) {
    & $Exe @Argv
    if ($LASTEXITCODE -ne 0) { throw "$(Split-Path -Leaf $Exe) $($Argv[0]) failed (exit $LASTEXITCODE)." }
}

$root = Split-Path -Parent $PSScriptRoot
Push-Location -LiteralPath $root
try {
    if (-not (Test-Path -LiteralPath '.git')) { throw 'Expected a Git checkout beside scripts.' }

    $git = Require-App 'git'
    $npm = Require-App 'npm.cmd'

    $localVercel = Join-Path $root 'node_modules\.bin\vercel.cmd'
    $globalVercel = Get-Command 'vercel' -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if (Test-Path -LiteralPath $localVercel -PathType Leaf) {
        $vercelExe = $localVercel
        $vercelPrefix = @()
    } elseif ($globalVercel) {
        $vercelExe = $globalVercel.Source
        $vercelPrefix = @()
    } else {
        $vercelExe = Require-App 'npx.cmd'
        $vercelPrefix = @('-y', 'vercel')
    }

    $branch = Invoke-Checked $git @('branch', '--show-current')
    if ($branch -ne 'main') { throw "Switch to main before shipping (current: $branch)." }

    # 1. Build & run full verification suite first (updates css/utilities.css if needed)
    Invoke-Checked $npm @('run', 'verify')

    # 2. Private path guard (never ship notes*, AGENTS.md, memory-bank, secrets)
    $privatePattern = '^(notes|notes2|notes3|memory-bank|\.env|\.clinerules|AGENTS\.md)|(\.(key|pem)$)'
    $trackedPrivate = @(Invoke-Checked $git @('ls-files', '--', 'notes', 'notes2', 'notes3', 'AGENTS.md', 'memory-bank'))
    $stagedDeletes = @(Invoke-Checked $git @('diff', '--cached', '--name-only', '--diff-filter=D'))
    $stillTracked = @($trackedPrivate | Where-Object { $_ -and ($stagedDeletes -notcontains $_) })
    if ($stillTracked.Count -gt 0) {
        throw "Refusing to ship: private files still tracked in Git:`n$($stillTracked -join "`n")"
    }

    # 3. Optionally stage public site & tooling paths
    $publicPaths = @(
        'index.html', 'tools.html', 'favicon.svg', 'package.json', 'package-lock.json',
        '.gitignore', '.vercelignore', 'css', 'js', 'assets', 'vendor', 'reports', 'scripts', 'test'
    )
    if ($StagePublic -and -not $DryRun) {
        $existing = @($publicPaths | Where-Object { Test-Path -LiteralPath $_ })
        if ($existing.Count -gt 0) {
            Invoke-Checked $git (@('add', '--') + $existing)
        }
    }

    # 4. Inspect git status for private leaks or unstaged changes
    $status = @(Invoke-Checked $git @('status', '--porcelain', '--untracked-files=all'))
    foreach ($line in $status) {
        if ($line.Length -lt 4) { continue }
        $idx = $line[0]
        $wt = $line[1]
        $path = $line.Substring(3).Trim('"')
        if ($path -match $privatePattern -and $idx -ne 'D') {
            throw "Refusing to ship: private path present in git status ($line)."
        }
        if (-not $DryRun) {
            if ($wt -ne ' ' -or $idx -notin @('M', 'A', 'D', 'R', 'C', 'T')) {
                throw "Unstaged or untracked file found ('$line'). Stage intended files or pass -StagePublic."
            }
        }
    }

    if ($DryRun) {
        Write-Host "[DryRun] Verified branch=main, npm run verify passed, private guard passed, vercel=$($vercelExe) $($vercelPrefix -join ' ')." -ForegroundColor Cyan
        if ($status.Count -gt 0) {
            Write-Host "[DryRun] Current git status entries ($($status.Count)):" -ForegroundColor Yellow
            $status | ForEach-Object { Write-Host "  $_" }
        } else {
            Write-Host '[DryRun] Working tree clean.' -ForegroundColor Green
        }
        return
    }

    if ($status.Count -gt 0) {
        Invoke-Checked $git @('commit', '-m', $Message)
    }

    if (@(Invoke-Checked $git @('status', '--porcelain', '--untracked-files=all')).Count -gt 0) {
        throw 'Working tree still dirty after commit; refusing to publish.'
    }

    Invoke-Checked $git @('push', 'origin', 'main')
    Invoke-Checked $vercelExe ($vercelPrefix + @('--prod', '--yes'))
    Write-Host 'Ship completed successfully.' -ForegroundColor Green
} finally {
    Pop-Location
}