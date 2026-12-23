$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
$env:FFMPEG=(Resolve-Path 'private-reels/ffmpeg.exe').Path
$env:REEL_PYTHON="$HOME/AppData/Local/Programs/Python/Python312/python.exe"
& 'C:/Program Files/nodejs/node.exe' --env-file="$HOME/Desktop/TexasCheapFlights/.env.vercel" scripts/reel-inbox.mjs *> private-reels/last-run.log
exit $LASTEXITCODE
