@echo off
title Membuka Jaringan MM Tour and Travel...
:: Cek apakah sudah berjalan sebagai Admin
net session >nul 2>&1
if %errorLevel% == 0 (
    goto :RunCommand
) else (
    echo Meminta Izin Keamanan Windows (Administrator)...
    echo Silakan klik "YES" pada pop-up yang muncul di layar Anda!
    powershell -Command "Start-Process cmd -ArgumentList '/c %~dpnx0' -Verb RunAs"
    exit /b
)

:RunCommand
echo ====================================================
echo Membuka Gerbang Jaringan Windows Firewall...
echo ====================================================
netsh advfirewall firewall delete rule name="MM Tour and Travel Server" >nul 2>&1
netsh advfirewall firewall add rule name="MM Tour and Travel Server" dir=in action=allow protocol=TCP localport=80,443,3000,3001
echo.
echo SELESAI! Gerbang jaringan sudah dibuka.
echo.
echo Sekarang HP atau PC lain di kantor PASTI BISA membuka webnya.
echo Silakan buka HP Anda, pastikan terhubung di WiFi kantor, lalu ketik:
echo http://192.168.1.4:3000
echo ====================================================
pause
