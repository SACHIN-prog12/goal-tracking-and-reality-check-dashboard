@echo off
TITLE Master Task Launcher
SET "PROJECT_DIR=%~dp0"

echo [1/3] Starting Backend Server...
start /min "Task Backend" cmd /c "cd /d %PROJECT_DIR%server && npm start"

echo [2/3] Starting Frontend Dev Server...
start /min "Task Frontend" cmd /c "cd /d %PROJECT_DIR%client && npm run dev"

echo [3/3] Waiting for servers to initialize...
timeout /t 5 /nobreak > nul

echo [DONE] Launching Master Task App...
start "" "http://localhost:5173"

echo This window will close in 3 seconds.
timeout /t 3 /nobreak > nul
exit
