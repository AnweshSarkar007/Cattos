param([Parameter(Mandatory = $true)][string]$SourceDirectory)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms

try {
    $installDirectory = Join-Path $env:LOCALAPPDATA 'Programs\Miso Desktop Pet'
    $exeSource = Join-Path $SourceDirectory 'MisoDesktopPet.exe'
    $exeTarget = Join-Path $installDirectory 'MisoDesktopPet.exe'
    if (-not (Test-Path -LiteralPath $exeSource)) { throw 'The Miso executable is missing from this setup package.' }

    New-Item -ItemType Directory -Force -Path $installDirectory | Out-Null
    Copy-Item -LiteralPath $exeSource -Destination $exeTarget -Force

    $shell = New-Object -ComObject WScript.Shell
    $shortcutPaths = @(
        (Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'Miso Desktop Pet.lnk'),
        (Join-Path ([Environment]::GetFolderPath('StartMenu')) 'Programs\Miso Desktop Pet.lnk')
    )
    foreach ($shortcutPath in $shortcutPaths) {
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $shortcutPath) | Out-Null
        $shortcut = $shell.CreateShortcut($shortcutPath)
        $shortcut.TargetPath = $exeTarget
        $shortcut.WorkingDirectory = $installDirectory
        $shortcut.IconLocation = "$exeTarget,0"
        $shortcut.Save()
    }

    $uninstallKey = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\MisoDesktopPet'
    New-Item -Path $uninstallKey -Force | Out-Null
    Set-ItemProperty -Path $uninstallKey -Name DisplayName -Value 'Miso Desktop Pet'
    Set-ItemProperty -Path $uninstallKey -Name DisplayVersion -Value '1.0.0'
    Set-ItemProperty -Path $uninstallKey -Name Publisher -Value 'Miso Desktop Pet'
    Set-ItemProperty -Path $uninstallKey -Name InstallLocation -Value $installDirectory
    Set-ItemProperty -Path $uninstallKey -Name DisplayIcon -Value $exeTarget
    Set-ItemProperty -Path $uninstallKey -Name UninstallString -Value ('"' + $exeTarget + '" --uninstall')
    New-ItemProperty -Path $uninstallKey -Name NoModify -PropertyType DWord -Value 1 -Force | Out-Null
    New-ItemProperty -Path $uninstallKey -Name NoRepair -PropertyType DWord -Value 1 -Force | Out-Null

    Start-Process -FilePath $exeTarget
    [System.Windows.Forms.MessageBox]::Show('Miso Desktop Pet is installed. You can launch it from the desktop or Start Menu shortcut.', 'Miso Desktop Pet Setup', 'OK', 'Information') | Out-Null
}
catch {
    [System.Windows.Forms.MessageBox]::Show($_.Exception.Message, 'Miso Desktop Pet Setup', 'OK', 'Error') | Out-Null
    exit 1
}
