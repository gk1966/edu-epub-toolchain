@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js LTS 22 or later from https://nodejs.org/ and try again.
  pause
  exit /b 1
)
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)"
if errorlevel 1 (
  echo Node.js 22 or later is required. Install it from https://nodejs.org/
  pause
  exit /b 1
)
rem The server uses port 4184 or, if it is busy, the next free port up to 4193.
rem To choose a port yourself: set PORT=5000 before running this file.
echo Keep this window open while you use the app. Close it to stop the app.
node server.js --open
pause
