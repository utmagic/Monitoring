@echo off
chcp 65001
echo ====================================
echo Stopping Monitoring App Services
echo ====================================
echo.

:: Nginx 중지
echo [1/3] Stopping Nginx...
cd C:\workspace\nginx-1.29.4
nginx -s quit
timeout /t 1

:: Node.js 프로세스 종료
echo [2/3] Stopping React Frontend...
taskkill /F /FI "WINDOWTITLE eq React*" 2>nul
taskkill /F /IM node.exe /T 2>nul

:: Python 프로세스 종료
echo [3/3] Stopping FastAPI Backend...
taskkill /F /FI "WINDOWTITLE eq FastAPI*" 2>nul

echo.
echo ====================================
echo All services stopped!
echo ====================================
pause