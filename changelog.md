
---
title: MM TOUR AND TRAVEL DASHBOARD - SYSTEM UPDATE LOG
author: MM Tour and Travel Development Team
date: 05 Agustus 2026
---

<div align="center">
    <img src="public/logo.png" width="150" alt="MM Tour and Travel Logo" />
    <br/>
    <h1><strong>OFFICIAL UPDATE & CHANGELOG REPORT</strong></h1>
    <p>MM Tour and Travel Dashboard System V1.2.0</p>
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
    *   Penambahan parameter minimum durasi hari sewa pada logika penggunaan voucher, sehingga kode promo tidak bisa disalahgunakan untuk durasi sewa yang tidak memenuhi syarat. Selain itu, pengecekan kode kini mendukung tombol **Enter** di *keyboard* selain menekan tombol Terapkan.
*   **Pembaruan Identitas Nota (Signature Branding)**
    *   Perubahan nama otoritas sistem pada area tanda tangan *admin* di seluruh Invoice dan Nota Pengembalian menjadi spesifik atas nama "ANANDA ALDIANSYAH" sebagai representasi MM Tour and Travel Team.
*   **Pembaruan Template WhatsApp Pengembalian**
    *   Sistem sekarang mendeteksi secara spesifik pesanan yang sudah dikembalikan namun *Sisa Tagihannya* belum dilunasi. Template pesan otomatis ke pelanggan akan menegaskan bahwa barang "SUDAH DIKEMBALIKAN namun status pesanan BELUM LUNAS".
*   **Paginasi Dinamis Pada Nota PDF (Dynamic PDF Pagination)**
    *   Nota cetak digital telah dilengkapi *Algoritma Auto-Pagination*. Jika keranjang pesanan pelanggan memuat lebih dari 6 (*enam*) varian/item, sistem secara cerdas akan menambahkan halaman ekstra/lanjutan khusus untuk daftar barang sebelum menampilkan halaman Syarat & Ketentuan dan Data Diri.

## 2. PEMBETULAN SISTEM & OPTIMALISASI (BUG FIXES & OPTIMIZATIONS)

*   **Migrasi & Perbaikan Algoritma QR Code**
    *   Sistem *generator* QR Code dipindah dari *third-party API* (api.qrserver.com) ke *internal engine (local qrcode module)*. Hal ini menuntaskan secara permanen (*bug fix*) masalah QR Code yang sering tertukar antar pesanan akibat penumpukan *cache* di server pihak ketiga.
*   **Pencegahan Error Limit Karakter Database (Google Sheets constraint)**
    *   Merombak ulang arsitektur penyimpanan gambar (KTP, Transfer, Wajah, Tanda Tangan). Penyimpanan diubah menjadi bentuk URL file fisik (*File Path*) dan tidak lagi menggunakan *Base64* murni ke database, sehingga sistem tidak akan *crash* saat berbenturan dengan limit 50.000 karakter milik Google Sheets.
*   **Perbaikan CORS Policy pada Generator PDF**
    *   Mengatasi isu *CORS (Cross-Origin Resource Sharing)* pada *engine* pembuat PDF (*html-to-image*) yang sebelumnya menyebabkan sistem gagal *(blank / error tak terdeteksi)* saat akan mencetak atau mengirim nota WhatsApp yang memuat tanda tangan/logo.
*   **Optimalisasi UI/UX (Notifikasi & Auto-Refresh)**
    *   Penambahan *Progress Indicator / Loading Blockers* (menggunakan *SweetAlert2*) saat sistem sedang memproses pesanan berat untuk mencegah admin melakukan klik ganda. Selain itu, sinkronisasi *realtime* telah dibetulkan, sehingga Dashboard otomatis memuat ulang (*auto-refresh*) data seketika setelah pesanan diselesaikan (baik Pickup maupun Return).
*   **Optimalisasi Performa Render (Anti-Lag)**
    *   Merombak sistem *render* Generator PDF di halaman *Buat Pesanan Baru*. Sistem sekarang tidak akan memproses *cache* HTML/DOM Nota di latar belakang secara *realtime* (yang sebelumnya menyebabkan *website* terasa sangat berat/lag saat mengetik atau menambah banyak barang). Rendering hanya dilakukan seketika saat tombol "Simpan" ditekan, membuat UI kembali sangat cepat dan enteng (ngebut).
*   **Integrasi Tombol 'Enter' Global**
    *   Sistem sekarang mendengarkan tombol **Enter** di *keyboard* untuk mengeksekusi aksi utama secara instan. Admin kini bisa menekan Enter untuk *Submit* Voucher, *Menyimpan Perubahan* di Edit Pesanan, dan *Menyelesaikan Pesanan* di *Action Modal* tanpa perlu menggunakan *mouse*.
*   **Standarisasi Visual Rincian Pembayaran**
    *   Tampilan rincian matematika pada Modal *Detail Pesanan / Riwayat Selesai* kini disesuaikan dengan standar *Rekap Keuangan*. Detail kini dengan tegas menampilkan `Total Sewa (Grand Total)`, `Sudah Dibayar`, dan `Sisa Tagihan` (membuang metrik membingungkan) untuk langsung menjawab pertanyaan finansial admin.
*   **Koreksi Kalkulasi Akuntansi (Keuangan)**
    *   Membetulkan *bug* pada halaman Keuangan di mana hitungan total pendapatan sebelumnya mengalami anomali penambahan karena kesalahan algoritma dalam pengurangan saldo (pengeluaran). Sistem sekarang menghitung saldo akhir (Laba Bersih) dengan mutlak dan akurat.
*   **Perbaikan Kalkulasi Tambahan Sewa (Add-Ons Balance Fixing)**
    *   Membetulkan *bug* kritikal terkait fitur *Edit Pesanan* (Add-On) yang sebelumnya gagal menyimpan item tambahan ke dalam *database*. Sistem sekarang akan mendata item baru dengan sempurna sekaligus membetulkan logika kalkulasi saat pelunasan, sehingga pesanan dengan status Lunas yang mendapat Tambahan Sewa tidak lagi merusak *Rekap Keuangan* yang menyebabkan efek domino surplus nominal.
*   **Perbaikan Kegagalan Render Tanda Tangan**
    *   Membetulkan kendala pada modul serah terima di mana kanvas Tanda Tangan pelanggan tertimpa oleh *cache* tanda tangan sebelumnya dari perangkat yang sama.
*   **Filter Bulan (Riwayat & Keuangan)**
    *   Menambahkan fitur *Dropdown* Filter Bulan secara dinamis (otomatis mendeteksi bulan yang tersedia dari rekam jejak) di halaman Dashboard (Tab Riwayat Selesai) dan halaman Rekap Keuangan untuk mempermudah penyortiran laporan per bulan.
*   **Perbaikan Sinkronisasi Status Katalog (Anti-Cache)**
    *   Menonaktifkan fitur *Static Caching* bawaan Next.js secara paksa pada *endpoint* `/api/catalog` agar status barang (seperti "Disewa" atau "Book") selalu ditarik baru dari Google Sheets secara *real-time*, membetulkan keluhan terkait stok katalog yang membeku.
*   **Pencegahan Duplikasi Order ID (Bug Multiple Orders)**
    *   Menuntaskan *bug* di mana jika admin membuat pesanan kedua tanpa melakukan *refresh* halaman, sistem malah menimpa pesanan pertama dengan menggunakan ID (Resi) yang sama secara persis (duplikasi ID). Kini ID Pesanan selalu diacak ulang (*regenerated*) otomatis setiap kali sebuah pesanan diselesaikan.

<br/><br/>
<div align="right">
  <p><strong>Credit Pengembang: Herdan Wahyu</strong></p>
</div>
