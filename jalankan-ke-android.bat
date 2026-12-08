@echo off
title Jalankan Aplikasi Mobile POLINELA ke HP / Emulator
echo ========================================================
echo   Menjalankan Aplikasi Mobile POLINELA ke Android
echo ========================================================
echo.
echo 1. Menjalankan Backend Node.js API (Port 3000)...
start "Backend POLINELA (Port 3000)" cmd /k "cd /d "%~dp0projects_mobile\projects_mobile\backend-node" && node index.js"

echo 2. Menyiapkan Environment Android & Java...
set "ANDROID_HOME=C:\Users\User\AppData\Local\Android\Sdk"
set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
set "PATH=%JAVA_HOME%\bin;%ANDROID_HOME%\platform-tools;%ANDROID_HOME%\emulator;%PATH%"

echo 3. Membangun & Membuka di Emulator / HP Android...
cd /d "%~dp0projects_mobile\projects_mobile\reservasi-kampus"
call npx expo run:android
pause
