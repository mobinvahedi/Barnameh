$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path $PSScriptRoot -Parent)
$version='1.0.0'
$src=(Resolve-Path "release/Barnameh-$version").Path
$work=(New-Item -ItemType Directory -Force ".qa/msi-$([guid]::NewGuid().ToString('N'))").FullName
$output="$work\Planner.msi"
$files=@('Barnameh.exe','README.txt','LICENSE.txt','NOTICE.txt','FontLicense.txt','Barnameh-LICENSE.txt')
$ddf=@('.OPTION EXPLICIT','.Set CabinetNameTemplate=Planner.cab','.Set DiskDirectoryTemplate=.','.Set CompressionType=MSZIP','.Set Cabinet=on','.Set Compress=on','.Set MaxDiskSize=0')
for($i=0;$i -lt $files.Count;$i++){ $ddf+='"'+$src+'\'+$files[$i]+'" F'+$i }
$ddf|Set-Content -LiteralPath "$work\files.ddf" -Encoding ASCII
Push-Location $work
try {makecab.exe /F files.ddf |Out-Null;if ($LASTEXITCODE){throw 'Cabinet build failed'}} finally { Pop-Location }
$wi=New-Object -ComObject WindowsInstaller.Installer
function Invoke-MsiMember($obj,$method,[object[]]$params,$kind='InvokeMethod'){
  try{$obj.GetType().InvokeMember($method,$kind,$null,$obj,$params)}
  catch{throw "Failed $method $params - $_"}
}
$db=Invoke-MsiMember $wi OpenDatabase @($output,3)
function Invoke-MsiSql([string]$sql,$rec=$null){
  $view=Invoke-MsiMember $db OpenView @($sql)
  if($null -eq $rec){Invoke-MsiMember $view Execute @()}else{Invoke-MsiMember $view Execute @($rec)}
  Invoke-MsiMember $view Close @()
}
function New-MsiTable([string]$table,[string]$schema,[string]$pk){
 $cols=$schema.Split(',')|ForEach-Object {$a,$b=$_.Split(' ',2);'`'+$a+'` '+$b}
 $keys=$pk.Split(',')|ForEach-Object {'`'+$_+'`'}
 Invoke-MsiSql ('CREATE TABLE `'+$table+'` ('+($cols -join ',')+' PRIMARY KEY '+($keys -join ',')+')')
}
function Add-MsiRow([string]$table,[string]$columns,[object[]]$values){
 $fields=$columns.Split(',')|ForEach-Object {'`'+$_+'`'}
 if($fields.Count -ne $values.Count){throw "Wrong field count for $table"}
 $rec=Invoke-MsiMember $wi CreateRecord @($values.Count)
 for($i=0;$i -lt $values.Count;$i++){
   $value=$values[$i]
   if($value -is [int]){Invoke-MsiMember $rec IntegerData @(($i+1),$value) SetProperty}
   elseif($value -is [IO.FileInfo]){Invoke-MsiMember $rec SetStream @(($i+1),$value.FullName)}
   else{Invoke-MsiMember $rec StringData @(($i+1),[string]$value) SetProperty}
 }
 Invoke-MsiSql ('INSERT INTO `'+$table+'` ('+($fields -join ',')+') VALUES ('+((@('?')*$fields.Count) -join ',')+')') $rec
}
$summary=Invoke-MsiMember $db SummaryInformation @(15) GetProperty
$summaryValues=@{2='Installation Database';3='Barnameh';4='Barnameh';7='x64;1033';9=([guid]::NewGuid().ToString('B').ToUpper());14=500;15=10;18='Barnameh';19=2}
foreach($entry in $summaryValues.GetEnumerator()){Invoke-MsiMember $summary Property @($entry.Key,$entry.Value) SetProperty}
Invoke-MsiMember $summary Persist @()
New-MsiTable Property 'Property CHAR(72) NOT NULL,Value CHAR(0) NOT NULL LOCALIZABLE' Property
$properties=@{ProductCode='{1BEB46A1-8234-4996-944E-6F66CBC47BD6}';UpgradeCode='{8E360431-C953-4904-8511-9F5E31776A9D}';ProductVersion=$version;ProductLanguage='1033';ProductName='Barnameh';Manufacturer='Barnameh';ARPDisplayIcon='Barnameh.exe';INSTALLLEVEL='1'}
foreach($entry in $properties.GetEnumerator()){Add-MsiRow Property 'Property,Value' @($entry.Key,$entry.Value)}
New-MsiTable Directory 'Directory CHAR(72) NOT NULL,Directory_Parent CHAR(72),DefaultDir CHAR(255) NOT NULL LOCALIZABLE' Directory
Add-MsiRow Directory 'Directory,DefaultDir' @('TARGETDIR','SourceDir')
foreach($r in @(@('LocalAppDataFolder','TARGETDIR','.'),@('ProgramsDir','LocalAppDataFolder','Programs'),@('INSTALLDIR','ProgramsDir','Barnameh'),@('ProgramMenuFolder','TARGETDIR','.'))){Add-MsiRow Directory 'Directory,Directory_Parent,DefaultDir' $r}
New-MsiTable Component 'Component CHAR(72) NOT NULL,ComponentId CHAR(38),Directory_ CHAR(72) NOT NULL,Attributes SHORT NOT NULL,Condition CHAR(255),KeyPath CHAR(72)' Component
Add-MsiRow Component 'Component,ComponentId,Directory_,Attributes,KeyPath' @('App','{655BB6A5-C383-4542-936D-CB2F9BCA09AF}','INSTALLDIR',260,'InstallPath')
New-MsiTable Registry 'Registry CHAR(72) NOT NULL,Root SHORT NOT NULL,Key CHAR(255) NOT NULL LOCALIZABLE,Name CHAR(255) LOCALIZABLE,Value CHAR(0) LOCALIZABLE,Component_ CHAR(72) NOT NULL' Registry
Add-MsiRow Registry 'Registry,Root,Key,Name,Value,Component_' @('InstallPath',1,'Software\Barnameh\1.0','InstallDir','[INSTALLDIR]','App')
New-MsiTable Feature 'Feature CHAR(38) NOT NULL,Feature_Parent CHAR(38),Title CHAR(64) LOCALIZABLE,Description CHAR(255) LOCALIZABLE,Display SHORT,Level SHORT NOT NULL,Directory_ CHAR(72),Attributes SHORT NOT NULL' Feature
Add-MsiRow Feature 'Feature,Title,Display,Level,Directory_,Attributes' @('Main','Barnameh',1,1,'INSTALLDIR',0)
New-MsiTable FeatureComponents 'Feature_ CHAR(38) NOT NULL,Component_ CHAR(72) NOT NULL' 'Feature_,Component_'
Add-MsiRow FeatureComponents 'Feature_,Component_' @('Main','App')
New-MsiTable File 'File CHAR(72) NOT NULL,Component_ CHAR(72) NOT NULL,FileName CHAR(255) NOT NULL LOCALIZABLE,FileSize LONG NOT NULL,Version CHAR(72),Language CHAR(20),Attributes SHORT,Sequence SHORT NOT NULL' File
for($i=0;$i -lt $files.Count;$i++){
 $file=Get-Item -LiteralPath "$src\$($files[$i])"
 $name=if($i -eq 4){'FONTLIC.TXT|FontLicense.txt'}elseif($i -eq 5){'BARLIC.TXT|Barnameh-LICENSE.txt'}else{$file.Name}
 Add-MsiRow File 'File,Component_,FileName,FileSize,Attributes,Sequence' @("F$i",'App',$name,[int]$file.Length,512,($i+1))
}
Invoke-MsiSql "UPDATE File SET Version='1.0.0.0' WHERE File='F0'"
New-MsiTable Media 'DiskId SHORT NOT NULL,LastSequence SHORT NOT NULL,DiskPrompt CHAR(64) LOCALIZABLE,Cabinet CHAR(255),VolumeLabel CHAR(32),Source CHAR(72)' DiskId
Add-MsiRow Media 'DiskId,LastSequence,Cabinet' @(1,6,'#Planner.cab')
Add-MsiRow _Streams 'Name,Data' @('Planner.cab',(Get-Item "$work\Planner.cab"))
New-MsiTable Icon 'Name CHAR(72) NOT NULL,Data OBJECT NOT NULL' Name
Add-MsiRow Icon 'Name,Data' @('Barnameh.exe',(Get-Item 'catalog/brand/planner.ico'))
New-MsiTable Shortcut 'Shortcut CHAR(72) NOT NULL,Directory_ CHAR(72) NOT NULL,Name CHAR(128) NOT NULL LOCALIZABLE,Component_ CHAR(72) NOT NULL,Target CHAR(72) NOT NULL,Arguments CHAR(255),Description CHAR(255) LOCALIZABLE,Hotkey SHORT,Icon_ CHAR(72),IconIndex SHORT,ShowCmd SHORT,WkDir CHAR(72)' Shortcut
Add-MsiRow Shortcut 'Shortcut,Directory_,Name,Component_,Target,WkDir' @('StartPlanner','ProgramMenuFolder','Barnameh','App','[#F0]','INSTALLDIR')
foreach($sequence in 'InstallExecuteSequence','AdminExecuteSequence'){
 New-MsiTable $sequence 'Action CHAR(72) NOT NULL,Condition CHAR(255),Sequence SHORT' Action
 $steps=if($sequence -eq 'AdminExecuteSequence'){'CostInitialize FileCost CostFinalize InstallValidate InstallInitialize InstallAdminPackage InstallFiles InstallFinalize'}else{'CostInitialize FileCost CostFinalize InstallValidate InstallInitialize ProcessComponents UnpublishFeatures RemoveShortcuts RemoveRegistryValues RemoveFiles RemoveFolders InstallFiles WriteRegistryValues CreateShortcuts RegisterUser RegisterProduct PublishFeatures PublishProduct InstallFinalize'}
 $i=0
 foreach($step in $steps.Split(' ')){ $i+=100;Add-MsiRow $sequence 'Action,Sequence' @($step,$i) }
}
Invoke-MsiMember $db Commit @()
$summary=$db=$wi=$null
[GC]::Collect();[GC]::WaitForPendingFinalizers()
Copy-Item -LiteralPath $output -Destination "release/Barnameh-$version-Setup-x64.msi" -Force
Write-Output 'Built Windows Installer package'
