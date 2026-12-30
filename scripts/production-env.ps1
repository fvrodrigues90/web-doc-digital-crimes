$productionRoot = Split-Path -Parent $PSScriptRoot
$productionTemp = Join-Path $productionRoot '.cache/temp'
if ([IO.Path]::GetTempPath().Contains('!')) {
    New-Item -Path $productionTemp -ItemType Directory -Force | Out-Null
    [Environment]::SetEnvironmentVariable('TEMP', $productionTemp, 'Process')
    [Environment]::SetEnvironmentVariable('TMP', $productionTemp, 'Process')
}
$productionBin = Join-Path $productionRoot '.cache/bin'
if (Test-Path -LiteralPath $productionBin -PathType Container) {
    if (($env:PATH -split [IO.Path]::PathSeparator) -notcontains $productionBin) {
        $env:PATH = $productionBin + [IO.Path]::PathSeparator + $env:PATH
    }
    $ffmpeg = Join-Path $productionBin 'ffmpeg.exe'
    $ffprobe = Join-Path $productionBin 'ffprobe.exe'
    if (-not $env:HYPERFRAMES_FFMPEG_PATH -and (Test-Path -LiteralPath $ffmpeg -PathType Leaf)) {
        $env:HYPERFRAMES_FFMPEG_PATH = $ffmpeg
    }
    if (-not $env:HYPERFRAMES_FFPROBE_PATH -and (Test-Path -LiteralPath $ffprobe -PathType Leaf)) {
        $env:HYPERFRAMES_FFPROBE_PATH = $ffprobe
    }
}

if (-not $env:CHROME_BIN) {
    $chrome = Join-Path $env:ProgramFiles 'Google/Chrome/Application/chrome.exe'
    if (Test-Path -LiteralPath $chrome -PathType Leaf) {
        $env:CHROME_BIN = $chrome
    }
}
if (-not $env:HYPERFRAMES_BROWSER_PATH -and $env:CHROME_BIN) {
    $env:HYPERFRAMES_BROWSER_PATH = $env:CHROME_BIN
}
if (-not $env:HYPERFRAMES_CACHE_DIR) {
    $env:HYPERFRAMES_CACHE_DIR = Join-Path $productionRoot '.cache/hyperframes'
}

$narrationVenv = Join-Path $productionRoot '.cache/narration-runtime/venv/Scripts/python.exe'
if (-not $env:NARRATION_PYTHON -and (Test-Path -LiteralPath $narrationVenv -PathType Leaf)) {
    $env:NARRATION_PYTHON = $narrationVenv
}
