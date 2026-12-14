@echo off
echo ===========================================
echo       MM TOUR AND TRAVEL DASHBOARD - SERVER
echo ===========================================
echo.
echo Menghidupkan server MM Tour and Travel, mohon tunggu...
echo Jendela ini JANGAN DITUTUP selama aplikasi digunakan!
echo.

:: Start Next.js and Wa-Server concurrently
start "MM Tour and Travel Server" cmd /k "npm run dev"

echo Menunggu server menyala (10 detik)...
timeout /t 10 /nobreak > NUL

echo.
echo Membuka aplikasi di browser...
start "" "http://localhost:3000"

exit
