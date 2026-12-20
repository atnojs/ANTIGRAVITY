@echo off
setlocal
cd /d "%~dp0"
if not exist "%~dp0tmp" mkdir "%~dp0tmp"
set "TEMP=%~dp0tmp"
set "TMP=%~dp0tmp"
set "FLOW_CHROME_PROFILE=%~dp0session\flowbot-profile"
".venv\Scripts\python.exe" flow.py login
if errorlevel 1 pause
