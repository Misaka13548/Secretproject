@echo off
setlocal
cd /d "%~dp0"
title Two-Person Schedule - Local Server

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js first.
  pause
  exit /b 1
)

echo Starting local server...
echo Open http://127.0.0.1:4173 in your browser.
echo Press Ctrl+C to stop the server.
echo.
node serve.mjs
if errorlevel 1 (
  echo.
  echo The server stopped with an error. Make sure port 4173 is free.
  pause
)
endlocal
