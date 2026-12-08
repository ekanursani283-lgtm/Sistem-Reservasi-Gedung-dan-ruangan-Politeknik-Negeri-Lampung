@echo off
title POLINELA Unified Platform Runner
echo ===================================================
echo     MEMULAI SISTEM TERPADU KAMPUS POLINELA
echo ===================================================
echo.
echo 1. Menjalankan Backend Node.js API (Port 3000)...
start "Backend POLINELA (Port 3000)" cmd /k "cd /d "%~dp0projects_mobile\projects_mobile\backend-node" && node index.js"

echo 2. Menjalankan Frontend Expo Web (Port 8081)...
start "Frontend POLINELA (Port 8081)" cmd /k "cd /d "%~dp0projects_mobile\projects_mobile\reservasi-kampus" && npx expo start --web"

echo.
echo Menunggu sistem siap...
timeout /t 5 >nul

echo 3. Membuka Platform Terpadu di Browser...
start http://localhost:8081

echo.
echo ===================================================
echo  Sistem Terpadu POLINELA Aktif!
echo  URL Utama: http://localhost:8081
echo ===================================================
echo.
