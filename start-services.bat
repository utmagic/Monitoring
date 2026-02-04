@echo off
chcp 65001
echo ====================================
echo Starting Monitoring App Services
echo ====================================
echo.

:: FastAPI Backend (가상환경 활성화와 실행을 한 줄로)
echo [1/3] Starting FastAPI Backend...
start "FastAPI Backend" cmd /k "cd C:\workspace\Code\monitoring-app\backend && venv\Scripts\activate.bat && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"
timeout /t 3

:: React Frontend
echo [2/3] Starting React Frontend...
start "React Frontend" cmd /k "cd C:\workspace\Code\monitoring-app\frontend && npm start"
timeout /t 3

:: Nginx
echo [3/3] Starting Nginx...
cd C:\workspace\nginx-1.29.4
start nginx

echo.
echo ====================================
echo All services started successfully!
echo ====================================
echo.
echo Access points:
echo - Main App (Nginx):  http://172.17.11.238
echo - React Direct:      http://172.17.11.238:3000
echo - FastAPI Direct:    http://0.0.0.0:8000
echo - FastAPI Docs:      http://172.17.11.238/docs
echo.
pause