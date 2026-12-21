param([string]$Message = 'chore: automated sync and deployment')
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
    $git = Require-App git
    $node = Require-App node
    $local = Join-Path $root 'node_modules\.bin\vercel.cmd'
    $vercel = if (Test-Path -LiteralPath $local -PathType Leaf) { $local } else { Require-App vercel }
    $branch = Invoke-Checked $git @('branch','--show-current')
    if ($branch -ne 'main') { throw 'Switch to main before shipping.' }
    $status = @(Invoke-Checked $git @('status','--porcelain','--untracked-files=all'))
    foreach ($line in $status) {
        if ($line.Length -lt 3 -or $line[1] -ne ' ' -or $line[0] -notin @('M','A','D','R','C','T')) { throw 'Review and stage all intended changes before shipping; unstaged or unresolved files found.' }
    }
    Invoke-Checked $node @('--test','test/analytics.test.mjs')
    if ($status.Count) { Invoke-Checked $git @('commit','-m',$Message) }
    if (@(Invoke-Checked $git @('status','--porcelain','--untracked-files=all')).Count) { throw 'Working tree changed; refusing to publish.' }
    Invoke-Checked $git @('push','origin','main')
    Invoke-Checked $vercel @('--prod','--yes')
    Write-Host 'Ship completed successfully.'
} finally { Pop-Location }
