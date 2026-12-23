param([switch]$Smoke)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path $PSScriptRoot -Parent)
$out = if($Smoke){'.qa\windows100'}else{'release\Barnameh-1.0.0'}
$libs = '.qa\tools\WebView2'
New-Item -ItemType Directory -Force -Path $out,$libs | Out-Null
$zip = '.qa/tools/wv2.zip'
if (!(Test-Path -LiteralPath $zip)) {
  Invoke-WebRequest -Uri 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.4402.50/microsoft.web.webview2.1.0.4402.50.nupkg' -OutFile $zip
}
if ((Get-FileHash $zip).Hash -ne 'CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B') { throw 'Unexpected WebView2 package' }
Add-Type -AssemblyName System.IO.Compression.FileSystem
$package = [IO.Compression.ZipFile]::OpenRead((Resolve-Path $zip).Path)
try {
  foreach ($name in 'build/native/x64/WebView2Loader.dll','lib/net462/Microsoft.Web.WebView2.Core.dll','lib/net462/Microsoft.Web.WebView2.WinForms.dll','LICENSE.txt','NOTICE.txt') {
    $file = $package.GetEntry($name)
    $target = Join-Path $(if($name.EndsWith('.dll')){$libs}else{$out}) $file.Name
    if (!(Test-Path $target)) { [IO.Compression.ZipFileExtensions]::ExtractToFile($file,$ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($target)) }
  }
} finally { $package.Dispose() }
$node = (Get-Command node.exe).Source
& $node catalog/build.mjs --desktop
if ($LASTEXITCODE) {throw 'Frontend build failed'}
$csc = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$flags = @('/nologo','/codepage:65001','/platform:x64','/optimize+','/target:winexe','/win32icon:catalog\brand\planner.ico','/win32manifest:desktop\app.manifest','/resource:.qa\desktop.html,ui','/resource:.qa\finish.wav,chime','/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/r:System.Web.Extensions.dll',"/r:$libs/Microsoft.Web.WebView2.WinForms.dll","/r:$libs/Microsoft.Web.WebView2.Core.dll")
foreach($dll in 'Microsoft.Web.WebView2.WinForms.dll','Microsoft.Web.WebView2.Core.dll','WebView2Loader.dll') {
    $flags += "/resource:$libs\$dll,$dll"
}
$flags += "/out:$out/Barnameh.exe"
if ($Smoke) { $flags += @('/define:QA','desktop\Smoke.cs') }
& $csc @flags desktop\Reminder.cs /r:Microsoft.CSharp.dll desktop\Launcher.cs desktop\Host.cs desktop\Mini.cs desktop\Experience.cs desktop\Database.cs
if ($LASTEXITCODE) {throw 'Windows build failed'}
Copy-Item node_modules/@fontsource-variable/vazirmatn/LICENSE (Join-Path $out 'FontLicense.txt') -Force
Copy-Item LICENSE (Join-Path $out 'Barnameh-LICENSE.txt') -Force
Copy-Item desktop/README.txt $out -Force
Write-Output "Built $out/Barnameh.exe"

