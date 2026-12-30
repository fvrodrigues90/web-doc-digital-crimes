param(
    [ValidateSet('stills','render','mix','all')]
    [string]$Stage='all',
    [int[]]$Scenes=@()
)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$project=Join-Path $root 'projects/atlas-toquio-1942'
$python=Join-Path $root '.cache/narration-runtime/venv/Scripts/python.exe'
if (-not (Test-Path -LiteralPath $python)) { $python='python' }
$scriptPath=Join-Path $project 'produzir.py'
if ($Stage -in @('stills','render','all')) {
    $flags=@()
    if ($Stage -eq 'stills') { $flags+='--stills' }
    if ($Scenes.Count) { $flags+='--only'; $flags+=$Scenes }
    & $python $scriptPath @flags
    if ($LASTEXITCODE) {exit $LASTEXITCODE}
}
if ($Stage -in @('all','mix')) {
    & $python $scriptPath --mix
    exit $LASTEXITCODE
}
