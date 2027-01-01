@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
 where py >nul 2>&1
 if errorlevel 1 (python -m venv .venv) else (py -3 -m venv .venv)
)
if not exist ".venv\Scripts\python.exe" goto error
if not exist ".venv\installed-v1" (
 ".venv\Scripts\python.exe" -m pip install -r requirements.txt
 if errorlevel 1 goto error
 echo ok>".venv\installed-v1"
)
".venv\Scripts\python.exe" server.py
pause
exit /b
:error
echo Kiem tra Python 3.12 va ket noi Internet.
pause
