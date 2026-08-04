
---
title: SKYRENT DASHBOARD - SYSTEM UPDATE LOG
author: Skyrent Development Team
date: 05 Agustus 2026
---

<div align="center">
    <img src="public/logo.png" width="150" alt="Skyrent Logo" />
    <br/>
    <h1><strong>OFFICIAL UPDATE & CHANGELOG REPORT</strong></h1>
    <p>Skyrent Dashboard System V1.2.0</p>
</div>

<hr/>

## 1. FITUR BARU (NEW FEATURES)

*   **Sistem Tanda Tangan Digital (Digital Signature)**
    *   Integrasi sistem *e-signature* secara langsung pada saat serah terima barang (*Pickup*) dan pengembalian (*Return*). Pelanggan maupun admin dapat membubuhkan tanda tangan langsung melalui layar perangkat (*smartphone* / tablet).
*   **Penyatuan Identitas & Bukti Transaksi di Nota (All-in-One Invoice)**
    *   Nota PDF telah ditingkatkan menjadi multi-halaman yang merangkum keseluruhan transaksi. Lampiran otomatis kini memuat: Foto KTP, Foto Wajah, Bukti Transfer, dan Tanda Tangan.
*   **Inklusi Syarat & Ketentuan Sewa**
    *   Sistem sekarang menyertakan lembaran "Syarat dan Ketentuan Sewa" secara otomatis ke dalam nota resmi untuk semua tipe pesanan (termasuk pesanan *Direct Checkout* / Langsung Ambil).
*   **Manajemen Trip/Perjalanan (Modul Keuangan)**
    *   Penambahan kategori "Trip" untuk mencatat detail biaya operasional perjalanan (seperti: bensin, parkir, dan tol) agar perhitungan laba rugi perusahaan lebih akurat.
*   **Pembaruan Sistem Diskon/Voucher**
    *   Penambahan parameter minimum durasi hari sewa pada logika penggunaan voucher, sehingga kode promo tidak bisa disalahgunakan untuk durasi sewa yang tidak memenuhi syarat.

## 2. PEMBETULAN SISTEM & OPTIMALISASI (BUG FIXES & OPTIMIZATIONS)

*   **Migrasi & Perbaikan Algoritma QR Code**
    *   Sistem *generator* QR Code dipindah dari *third-party API* (api.qrserver.com) ke *internal engine (local qrcode module)*. Hal ini menuntaskan secara permanen (*bug fix*) masalah QR Code yang sering tertukar antar pesanan akibat penumpukan *cache* di server pihak ketiga.
*   **Pencegahan Error Limit Karakter Database (Google Sheets constraint)**
    *   Merombak ulang arsitektur penyimpanan gambar (KTP, Transfer, Wajah, Tanda Tangan). Penyimpanan diubah menjadi bentuk URL file fisik (*File Path*) dan tidak lagi menggunakan *Base64* murni ke database, sehingga sistem tidak akan *crash* saat berbenturan dengan limit 50.000 karakter milik Google Sheets.
*   **Perbaikan CORS Policy pada Generator PDF**
    *   Mengatasi isu *CORS (Cross-Origin Resource Sharing)* pada *engine* pembuat PDF (*html-to-image*) yang sebelumnya menyebabkan sistem gagal *(blank / error tak terdeteksi)* saat akan mencetak atau mengirim nota WhatsApp yang memuat tanda tangan/logo.
*   **Optimalisasi UI/UX (Notifikasi & Auto-Refresh)**
    *   Penambahan *Progress Indicator / Loading Blockers* (menggunakan *SweetAlert2*) saat sistem sedang memproses pesanan berat untuk mencegah admin melakukan klik ganda. Selain itu, sinkronisasi *realtime* telah dibetulkan, sehingga Dashboard otomatis memuat ulang (*auto-refresh*) data seketika setelah pesanan diselesaikan (baik Pickup maupun Return).
*   **Koreksi Kalkulasi Akuntansi (Keuangan)**
    *   Membetulkan *bug* pada halaman Keuangan di mana hitungan total pendapatan sebelumnya mengalami anomali penambahan karena kesalahan algoritma dalam pengurangan saldo (pengeluaran). Sistem sekarang menghitung saldo akhir (Laba Bersih) dengan mutlak dan akurat.

<br/><br/>
<div align="right">
  <p>Dilaporkan oleh,<br/><br/><br/><strong>Tim Pengembang Sistem Skyrent</strong></p>
</div>

