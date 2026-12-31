@echo off
title NovaCart Launcher

start "NovaCart Backend (8081)" cmd /k "cd /d %~dp0backend && title NovaCart Backend (8081) && mvnw.cmd spring-boot:run"

timeout /t 3 /nobreak >nul

start "NovaCart Frontend (5174)" cmd /k "cd /d %~dp0frontend && title NovaCart Frontend (5174) && npm run dev"

echo.
echo   - Backend API:  http://localhost:8081
echo   - Frontend Web: http://localhost:5174
echo   (Giu mo 2 cua so server trong khi su dung)
pause
