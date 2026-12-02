$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$dist = Join-Path $root 'dist'
$target = Join-Path $dist 'Miso-Desktop-Pet-Setup.exe'
$sedPath = Join-Path $dist 'Miso-Desktop-Pet-Setup.sed'
$installerDir = Join-Path $root 'installer'
$exePath = Join-Path $dist 'MisoDesktopPet.exe'
if (-not (Test-Path -LiteralPath $exePath)) { throw 'Build dist\MisoDesktopPet.exe first.' }

$sed = @"
[Version]
Class=IEXPRESS
SEDVersion=3
[Options]
PackagePurpose=InstallApp
ShowInstallProgramWindow=1
HideExtractAnimation=0
UseLongFileName=1
InsideCompressed=0
CAB_FixedSize=0
CAB_ResvCodeSigning=0
RebootMode=N
InstallPrompt=%InstallPrompt%
DisplayLicense=
FinishMessage=%FinishMessage%
TargetName=$target
FriendlyName=%FriendlyName%
AppLaunched=%AppLaunched%
PostInstallCmd=<None>
AdminQuietInstCmd=
UserQuietInstCmd=
SourceFiles=SourceFiles
[SourceFiles]
SourceFiles0=$installerDir
SourceFiles1=$dist
[SourceFiles0]
%FILE0%=
%FILE1%=
[SourceFiles1]
%FILE2%=
[Strings]
InstallPrompt=Install Miso Desktop Pet for your Windows account?
FinishMessage=Miso Desktop Pet has been installed.
FriendlyName=Miso Desktop Pet Setup
AppLaunched=Install-Miso.cmd
FILE0=Install-Miso.cmd
FILE1=Install-Miso.ps1
FILE2=MisoDesktopPet.exe
"@
[System.IO.File]::WriteAllText($sedPath, $sed, [System.Text.Encoding]::Default)
$iexpress = Join-Path $env:WINDIR 'System32\iexpress.exe'
& $iexpress /N /Q $sedPath
if (-not (Test-Path -LiteralPath $target)) { throw 'IExpress did not create the installer.' }
Write-Output "Created $target"
