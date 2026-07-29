@echo off
echo ===========================================
echo       SKYRENT DASHBOARD - SERVER
echo ===========================================
echo.
echo Menghidupkan server Skyrent, mohon tunggu...
echo Jendela ini JANGAN DITUTUP selama aplikasi digunakan!
echo.

:: Start Next.js and Wa-Server concurrently
start "Skyrent Server" cmd /k "npm run dev"

echo Menunggu server menyala (10 detik)...
timeout /t 10 /nobreak > NUL

echo.
echo Membuka aplikasi di browser...
start "" "http://localhost:3000"

exit
