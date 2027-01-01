@echo off
cd /d "%~dp0"
where py >nul 2>nul && (py -3 desktop\launcher.py & goto :end)
python desktop\launcher.py
:end
pause
