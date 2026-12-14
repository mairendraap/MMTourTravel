@echo off
title Memulai MM Tour and Travel di Docker...
echo ====================================================
echo Menyiapkan Lingkungan Docker untuk MM Tour and Travel Dashboard
echo ====================================================
echo.
echo Pastikan aplikasi Docker Desktop sudah terbuka dan berjalan!
echo Jika muncul pesan error, silakan buka Docker Desktop terlebih dahulu.
echo.
docker-compose up --build -d
echo.
echo ====================================================
echo SELESAI! 
echo MM Tour and Travel Dashboard dan Bot WhatsApp sudah berjalan di background.
echo Anda bisa menutup jendela hitam ini sekarang.
echo.
echo Akses Dashboard di PC ini: http://localhost:3000
echo Akses dari HP/Jaringan: http://(IP_PC_ANDA):3000
echo ====================================================
pause
