# Run in PowerShell from the unpacked project folder: .\setup.ps1
[CmdletBinding()]
param([string]$PythonExecutable)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
. ./scripts/production-env.ps1
Write-Host 'LAST PERSPECTIVE - setup (Windows)'
foreach ($cmd in @('node','npm.cmd','ffmpeg','ffprobe','curl.exe')) {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) { throw "Missing prerequisite: $cmd. Install it and restart PowerShell." }
}
$major = [int]((node --version).TrimStart('v').Split('.')[0])
if ($major -lt 22) { throw 'Node.js 22+ is required.' }
npm.cmd ci --cache .cache/npm --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' }
foreach ($script in @('sync:fonts','sync:gsap','sync:maplibre','mcp:configure','doctor')) {
  npm.cmd run $script
  if ($LASTEXITCODE -ne 0) { throw "Failed: $script" }
}
if ($PythonExecutable) {
  $previousNarrationPython = $env:NARRATION_PYTHON
  try {
    $env:NARRATION_PYTHON = (Resolve-Path -LiteralPath $PythonExecutable).Path
    npm.cmd run narration:setup
    if ($LASTEXITCODE -ne 0) { throw 'Failed: narration:setup' }
    & .\.cache\narration-runtime\venv\Scripts\python.exe -m pip install -r scripts/video-python-requirements.txt
    if ($LASTEXITCODE -ne 0) { throw 'Failed: Python video dependencies' }
  } finally {
    $env:NARRATION_PYTHON = $previousNarrationPython
  }
  . ./scripts/production-env.ps1
}
Write-Host 'Open this folder in Codex. For tests and provider status, see docs/AMBIENTE-PT-BR.md.'
