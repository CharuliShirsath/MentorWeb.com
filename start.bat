@echo off
cd /d "%~dp0"
start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start http://localhost:3000/admin"
node server.js
pause
