@echo off
rem Keeps the OBRIUM recorder running: starts it again if it stops. Close this window to end it.
set "PYTHONPATH=%~dp0..\src"
set "PYTHONUTF8=1"
set "PYTHONDONTWRITEBYTECODE=1"
set "PY=%LOCALAPPDATA%\TradingSoftware\venv\Scripts\python.exe"
if not exist "%PY%" set "PY=python"
:again
"%PY%" -m tradinglab.recorder
echo The recorder stopped. Starting again in 5 seconds.
ping -n 6 127.0.0.1 >nul
goto again
