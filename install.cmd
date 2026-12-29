@echo off
setlocal
set "runtime=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if not exist "%runtime%" set "runtime=node.exe"
"%runtime%" "%~dp0setup.cjs" --install
if errorlevel 1 exit /b 1
"%runtime%" "%~dp0setup.cjs" --verify
