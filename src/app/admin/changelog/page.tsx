'use client';

import React, { useEffect } from 'react';
import { FileText, CheckCircle } from 'lucide-react';

export default function ChangelogPage() {
  useEffect(() => {
    // Automatically open print dialog after a short delay for styles to load
    const timer = setTimeout(() => {
      window.print();
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="bg-gray-100 min-h-screen py-8 print:bg-white print:py-0">
      <div className="max-w-[210mm] mx-auto bg-white p-12 shadow-lg print:shadow-none print:max-w-none print:p-8" style={{ minHeight: '297mm' }}>
        
        {/* HEADER */}
        <div className="text-center mb-10 border-b-2 border-sky-600 pb-8">
          <img src="/logo.png" alt="MM Tour and Travel" className="h-20 mx-auto mb-4 object-contain" onError={(e) => e.currentTarget.style.display = 'none'} />
          <h1 className="text-3xl font-black text-gray-900 mb-2 uppercase tracking-wide">Official Update & Changelog Report</h1>
          <p className="text-sky-700 font-semibold text-lg">MM Tour and Travel Dashboard System V1.2.0</p>
          <p className="text-gray-500 mt-2 text-sm">Tanggal Rilis: 05 Agustus 2026</p>
        </div>

        {/* SECTION 1 */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-6 bg-sky-50 px-4 py-2 rounded-lg border border-sky-100">
            <CheckCircle className="w-6 h-6 text-sky-600" />
            <h2 className="text-xl font-bold text-sky-900">1. FITUR BARU (NEW FEATURES)</h2>
          </div>
          
          <div className="space-y-6 pl-4">
            <div>
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-sky-500 rounded-full"></span>
                Sistem Tanda Tangan Digital (Digital Signature)
              </h3>
              <p className="text-gray-600 leading-relaxed text-sm">
                Integrasi sistem <em>e-signature</em> secara langsung pada saat serah terima barang (Pickup) dan pengembalian (Return). Pelanggan maupun admin dapat membubuhkan tanda tangan langsung melalui layar perangkat (smartphone / tablet).
              </p>
            </div>
            
            <div>
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-sky-500 rounded-full"></span>
                Penyatuan Identitas & Bukti Transaksi di Nota (All-in-One Invoice)
              </h3>
              <p className="text-gray-600 leading-relaxed text-sm">
                Nota PDF telah ditingkatkan menjadi multi-halaman yang merangkum keseluruhan transaksi. Lampiran otomatis kini memuat: Foto KTP, Foto Wajah, Bukti Transfer, dan Tanda Tangan.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-sky-500 rounded-full"></span>
                Inklusi Syarat & Ketentuan Sewa
              </h3>
              <p className="text-gray-600 leading-relaxed text-sm">
                Sistem sekarang menyertakan lembaran "Syarat dan Ketentuan Sewa" secara otomatis ke dalam nota resmi untuk semua tipe pesanan (termasuk pesanan Direct Checkout / Langsung Ambil).
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-sky-500 rounded-full"></span>
                Manajemen Trip/Perjalanan (Modul Keuangan)
              </h3>
              <p className="text-gray-600 leading-relaxed text-sm">
                Penambahan kategori "Trip" untuk mencatat detail biaya operasional perjalanan (seperti: bensin, parkir, dan tol) agar perhitungan laba rugi perusahaan lebih akurat.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-sky-500 rounded-full"></span>
                Pembaruan Sistem Diskon/Voucher
              </h3>
              <p className="text-gray-600 leading-relaxed text-sm">
                Penambahan parameter minimum durasi hari sewa pada logika penggunaan voucher, sehingga kode promo tidak bisa disalahgunakan untuk durasi sewa yang tidak memenuhi syarat.
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 2 */}
        <div className="mb-10 page-break-before-auto">
          <div className="flex items-center gap-3 mb-6 bg-orange-50 px-4 py-2 rounded-lg border border-orange-100">
            <FileText className="w-6 h-6 text-orange-600" />
            <h2 className="text-xl font-bold text-orange-900">2. PEMBETULAN SISTEM (BUG FIXES & OPTIMIZATIONS)</h2>
          </div>
          
          <div className="space-y-6 pl-4">
            <div>
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                Migrasi & Perbaikan Algoritma QR Code
              </h3>
              <p className="text-gray-600 leading-relaxed text-sm">
                Sistem generator QR Code dipindah dari third-party API ke internal engine (local qrcode module). Hal ini menuntaskan secara permanen (bug fix) masalah QR Code yang sering tertukar antar pesanan akibat penumpukan cache di server pihak ketiga.
              </p>
            </div>
            
            <div>
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                Pencegahan Error Limit Karakter Database (Google Sheets constraint)
              </h3>
              <p className="text-gray-600 leading-relaxed text-sm">
                Merombak ulang arsitektur penyimpanan gambar (KTP, Transfer, Wajah, Tanda Tangan). Penyimpanan diubah menjadi bentuk URL file fisik (File Path) dan tidak lagi menggunakan Base64 murni ke database, sehingga sistem tidak akan crash saat berbenturan dengan limit 50.000 karakter milik Google Sheets.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                Perbaikan CORS Policy pada Generator PDF
              </h3>
              <p className="text-gray-600 leading-relaxed text-sm">
                Mengatasi isu CORS (Cross-Origin Resource Sharing) pada engine pembuat PDF (html-to-image) yang sebelumnya menyebabkan sistem gagal (blank screen / error tak terdeteksi) saat akan mencetak atau mengirim nota WhatsApp yang memuat tanda tangan atau logo perusahaan.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                Optimalisasi UI/UX (Notifikasi & Auto-Refresh)
              </h3>
              <p className="text-gray-600 leading-relaxed text-sm">
                Penambahan Progress Indicator / Loading Blockers (menggunakan SweetAlert2) saat sistem sedang memproses pesanan berat untuk mencegah admin melakukan klik ganda. Selain itu, sinkronisasi realtime telah dibetulkan, sehingga Dashboard otomatis memuat ulang (auto-refresh) data seketika setelah pesanan diselesaikan (baik Pickup maupun Return).
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                Koreksi Kalkulasi Akuntansi (Keuangan)
              </h3>
              <p className="text-gray-600 leading-relaxed text-sm">
                Membetulkan bug pada halaman Keuangan di mana hitungan total pendapatan sebelumnya mengalami anomali penambahan karena kesalahan algoritma dalam pengurangan saldo (pengeluaran). Sistem sekarang menghitung saldo akhir (Laba Bersih) dengan mutlak dan akurat.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                Koreksi Alur Pelunasan & Sisa Tagihan (Zero Balance Edge Case)
              </h3>
              <p className="text-gray-600 leading-relaxed text-sm">
                Memperbaiki sistem salah kalkulasi Sisa Tagihan saat pelanggan mengembalikan barang. Sistem kini dapat membedakan status Lunas murni dengan status Lunas yang memiliki tambahan biaya/denda susulan (via Edit Invoice). Judul konfirmasi juga dinamis berubah menjadi "Pengembalian Pesanan" jika tidak ada tagihan, menghindari kebingungan admin.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                Peningkatan Keamanan Kiosk Mode (Tanda Tangan)
              </h3>
              <p className="text-gray-600 leading-relaxed text-sm">
                Menutup celah keamanan pada antarmuka Tanda Tangan Digital dengan menyembunyikan Navbar dan Sidebar (Lockdown). Hal ini mencegah pelanggan yang sedang meminjam perangkat kasir (smartphone/tablet) untuk mengakses modul rahasia secara tidak sengaja (seperti Keuangan atau pengaturan WhatsApp).
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                Pembersihan Storage Otomatis (Auto-Cleanup Cron Job)
              </h3>
              <p className="text-gray-600 leading-relaxed text-sm">
                Menginjeksi robot pembersih otomatis pada background server untuk mendeteksi dan melenyapkan (purge) foto/berkas pesanan lama (KTP, Wajah, Bukti Transfer) yang umurnya telah melewati 30 hari. Hal ini menjamin ruang penyimpanan (Storage) VPS selalu bersih dan ringan untuk operasional jangka panjang.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                Bypass Static Cache (Dynamic API Proxy untuk Nota)
              </h3>
              <p className="text-gray-600 leading-relaxed text-sm">
                Menyempurnakan pemuatan gambar pada generator PDF dengan mengalihkan aset foto lokal menggunakan Dynamic Router Next.js. Pembaruan ini menyapu bersih masalah gambar (seperti tanda tangan) yang sering nge-blank / gagal dimuat karena terblokir cache internal saat di-hosting menggunakan Docker.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                Filter Bulan (Riwayat & Keuangan)
              </h3>
              <p className="text-gray-600 leading-relaxed text-sm">
                Menambahkan fitur Dropdown Filter Bulan secara dinamis (otomatis mendeteksi bulan yang tersedia dari rekam jejak) di halaman Dashboard (Tab Riwayat Selesai) dan halaman Rekap Keuangan untuk mempermudah penyortiran laporan per bulan.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                Perbaikan Sinkronisasi Status Katalog (Anti-Cache)
              </h3>
              <p className="text-gray-600 leading-relaxed text-sm">
                Menonaktifkan fitur Static Caching bawaan Next.js secara paksa pada endpoint /api/catalog agar status barang (seperti "Disewa" atau "Book") selalu ditarik baru dari Google Sheets secara real-time, membetulkan keluhan terkait stok katalog yang membeku.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2 mb-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                Pencegahan Duplikasi Order ID (Bug Multiple Orders)
              </h3>
              <p className="text-gray-600 leading-relaxed text-sm">
                Menuntaskan bug di mana jika admin membuat pesanan kedua tanpa melakukan refresh halaman, sistem malah menimpa pesanan pertama dengan menggunakan ID (Resi) yang sama secara persis (duplikasi ID). Kini ID Pesanan selalu diacak ulang (regenerated) otomatis setiap kali sebuah pesanan diselesaikan.
              </p>
            </div>
          </div>
        </div>

        {/* FOOTER SIGNATURE */}
        <div className="mt-16 flex justify-end">
          <div className="text-center w-64">
            <p className="text-gray-500 text-sm mb-2">Credit Pengembang:</p>
            <p className="font-bold text-gray-800 text-lg">Herdan Wahyu</p>
          </div>
        </div>

        {/* Print Instruction for Web View */}
        <div className="mt-8 text-center print:hidden">
          <button onClick={() => window.print()} className="px-6 py-3 bg-sky-600 text-white rounded-xl font-bold shadow-sm hover:bg-sky-700 transition-colors">
            Cetak Laporan ke PDF
          </button>
          <p className="text-xs text-gray-400 mt-2">Untuk menyimpan sebagai PDF, pastikan memilih "Save as PDF" di menu cetak browser.</p>
        </div>

      </div>

      <style jsx global>{`
        @media print {
          body {
            background-color: white !important;
            margin: 0;
            padding: 0;
          }
          @page {
            size: A4;
            margin: 15mm;
          }
        }
      `}</style>
    </div>
  );
}
