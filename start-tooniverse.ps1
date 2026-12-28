# Build and launch a local TOONIVERSE server.
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
npm.cmd run build
if($LASTEXITCODE -ne 0){throw 'Frontend build failed.'}
Write-Host 'Open http://127.0.0.1:8000 in your browser. Press Ctrl+C to stop.'
& .\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
