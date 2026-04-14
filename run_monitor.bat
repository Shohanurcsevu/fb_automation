@echo off
echo Starting Facebook Monitor...
:loop
node monitor.js
echo.
echo Waiting 15 minutes for next scan... (Press Ctrl+C to stop)
timeout /t 900
goto loop
