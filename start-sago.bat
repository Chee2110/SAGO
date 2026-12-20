@echo off
chcp 65001 > nul
echo =======================================================
echo    🚀 KHỞI ĐỘNG HỆ THỐNG SAGO CONTROL TOWER v2.2
echo =======================================================
echo.

echo [1/3] Đang kiểm tra và khởi động Docker Containers...
docker compose up -d
if %errorlevel% neq 0 (
    echo [!] Khong the khoi dong Docker. Vui long kiem tra Docker Desktop.
    pause
    exit /b %errorlevel%
)

echo.
echo [2/3] Khởi động Backend API Server (Port 4000)...
start "SAGO Backend API (Port 4000)" cmd /k "cd /d backend && npm run start"

timeout /t 3 /nobreak > nul

echo.
echo [3/4] Khởi động BOSOL AI Drawing Engine (Port 8001)...
start "SAGO BOSOL Drawing Engine (Port 8001)" cmd /k "cd /d bosol-drawing-engine && python server.py"

timeout /t 2 /nobreak > nul

echo.
echo [4/4] Khởi động Web Control Tower Frontend (Port 3001)...
start "SAGO Web Frontend (Port 3001)" cmd /k "cd /d frontend && npm run start"

timeout /t 2 /nobreak > nul

echo.
echo =======================================================
echo  ✓ Đã khởi động xong toàn bộ hệ sinh thái SAGO!
echo  - Frontend Web:       http://localhost:3001/auth/login
echo  - Backend API:        http://localhost:4000
echo  - BOSOL Drawing AI:   http://localhost:8001/api/drawing/health
echo  - Swagger Docs:       http://localhost:4000/api/docs
echo  - CSDL PostgreSQL:    localhost:5434 (sago_db)
echo  - Redis Cache:        localhost:6382
echo =======================================================
echo.

start http://localhost:3001/auth/login
