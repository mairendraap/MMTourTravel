@echo off
title Memulai MM Tour and Travel Online (Localtunnel)...
echo ====================================================
echo 1. Menyalakan Server MM Tour and Travel (Next.js dan WA Bot)...
echo ====================================================
start "MM Tour and Travel Server" cmd /k "npm run dev"
echo Menunggu server menyala (10 detik)...
timeout /t 10 /nobreak >nul
echo.
echo ====================================================
echo 2. Membuka Terowongan (Tunnel) ke Internet...
echo ====================================================
echo.
echo Sedang membuat Link Publik via SSH. Tunggu sebentar...
echo Jika berhasil, cari tulisan berbunyi "https://[acak].lhr.life"
echo.
echo Salin link tersebut dan buka di HP Anda!
echo (Jendela hitam ini JANGAN DITUTUP selama Anda ingin webnya bisa diakses)
echo.
ssh -o StrictHostKeyChecking=accept-new -R 80:localhost:3000 nokey@localhost.run
pause
