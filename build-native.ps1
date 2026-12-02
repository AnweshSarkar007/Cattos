$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$compiler = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$source = Join-Path $projectRoot 'native\MisoDesktopPet.cs'
$outputDir = Join-Path $projectRoot 'dist'
$output = Join-Path $outputDir 'MisoDesktopPet.exe'
$frameRoot = Join-Path $projectRoot '.pet-work\miso\qa\frames'
$frameStates = @('idle', 'waving', 'running-left', 'running-right')

if (-not (Test-Path -LiteralPath $compiler)) {
    throw 'The .NET Framework C# compiler was not found. Install Visual Studio Build Tools or use the Electron build.'
}
if (-not (Test-Path -LiteralPath $source)) { throw "Missing source: $source" }
New-Item -ItemType Directory -Force -Path $outputDir | Out-Null

$arguments = @(
    '/nologo',
    '/target:winexe',
    '/platform:x64',
    "/out:$output",
    '/reference:System.Windows.Forms.dll',
    '/reference:System.Drawing.dll'
)
foreach ($state in $frameStates) {
    $statePath = Join-Path $frameRoot $state
    if (-not (Test-Path -LiteralPath $statePath)) { throw "Missing sprite folder: $statePath" }
    foreach ($image in (Get-ChildItem -LiteralPath $statePath -Filter '*.png' -File | Sort-Object Name)) {
        $resourceName = "MisoFrames.$state.$($image.BaseName)"
        $arguments += "/resource:$($image.FullName),$resourceName"
    }
}
$arguments += $source
& $compiler @arguments
if ($LASTEXITCODE -ne 0) { throw "C# compilation failed with exit code $LASTEXITCODE" }
Write-Output "Created $output"
