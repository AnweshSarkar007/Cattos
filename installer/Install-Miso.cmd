@echo off
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0Install-Miso.ps1" -SourceDirectory "%~dp0"
exit /b %errorlevel%
