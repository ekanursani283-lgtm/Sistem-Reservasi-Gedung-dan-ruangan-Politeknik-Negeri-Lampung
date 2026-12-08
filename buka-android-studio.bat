@echo off
title Buka Proyek di Android Studio
echo ========================================================
echo   Membuka Proyek Mobile POLINELA di Android Studio...
echo ========================================================
echo.
echo Membuka folder native android:
echo %~dp0projects_mobile\projects_mobile\reservasi-kampus\android
echo.
start "" "C:\Program Files\Android\Android Studio\bin\studio64.exe" "%~dp0projects_mobile\projects_mobile\reservasi-kampus\android"
echo Android Studio sedang dibuka. Tunggu hingga Gradle Sync selesai, lalu tekan tombol Run (Play).
echo.
