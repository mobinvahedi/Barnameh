$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
& ./desktop/build.ps1
& ./desktop/installer.ps1
$version=(Get-Content package.json -Raw | ConvertFrom-Json).version
$base="release/Barnameh-$version"
Compress-Archive -LiteralPath $base -DestinationPath "$base-win-x64.zip" -Force
Get-FileHash "$base/Barnameh.exe","$base-Setup-x64.msi","$base-win-x64.zip" | ForEach-Object {$_.Hash+'  '+(Split-Path $_.Path -Leaf)} | Set-Content "release/SHA256-$version.txt" -Encoding ascii
node landing/build.mjs
if($LASTEXITCODE){throw 'Landing build failed'}
node landing/test.cjs
if($LASTEXITCODE){throw 'Landing test failed'}
