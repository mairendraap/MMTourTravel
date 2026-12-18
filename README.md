# MM Beau Journey Tour & Travel

Satu aplikasi Next.js berisi dua bagian:

- **Landing** di `/`: situs untuk pengunjung (paket wisata, sewa alat hiking, mobil + driver).
- **Dashboard admin** di `/admin`: kasir, jadwal, katalog, dan keuangan untuk staf. Datanya di Google Sheets, pembayaran QRIS lewat Midtrans, nota dikirim lewat bot WhatsApp.

Dibuat dengan Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, dan Zustand.

Branch `production` menggabungkan `landing` (tampilan) dan `master` (dashboard dan backend).

## Menjalankan

Butuh Node.js 20.9 atau lebih baru.

```bash
npm install
npm run dev
```

Buka http://localhost:3000 untuk landing dan http://localhost:3000/admin untuk dashboard.

Dashboard dan API butuh dua file rahasia di akar proyek. Keduanya tidak ikut masuk git, jadi minta ke pemilik backend:

- `.env.local`: kunci Midtrans.
- `mmtourandtravel-dashboard-*.json`: kunci akun layanan Google untuk Sheets.

Tanpa kedua file itu landing tetap jalan, tapi login admin dan `/api/*` akan gagal.

| Perintah | Guna |
| --- | --- |
| `npm run dev` | Next.js (port 3000) dan bot WhatsApp `wa-server.js` (port 3001) sekaligus |
| `npm run dev:web` | Next.js saja, tanpa bot WhatsApp |
| `npm run build` lalu `npm start` | Versi produksi |
| `npm run start:docker` | Yang dijalankan di dalam Docker (Next.js dan bot WhatsApp) |
| `npm run lint` | Cek gaya kode |
| `npm run typecheck` | Cek tipe TypeScript |

Di server, aplikasi dijalankan lewat `docker-compose.yml`, dan Caddy meneruskan mmbeaujourney.com ke sana.

## Halaman

| Alamat | Isi |
| --- | --- |
| `/` | Landing page |
| `/pesan` | Atur pesanan dan isi data |
| `/pesan/pembayaran` | Pilih cara bayar |
| `/pesan/tiket` | Tiket dan status |
| `/admin/login` | Login staf dengan PIN |
| `/admin` | Ringkasan dashboard |
| `/admin/new-order` | Kasir: pesanan baru, foto KTP, voucher, QRIS, tanda tangan, nota |
| `/admin/active-rentals` | Sewa yang sedang jalan |
| `/admin/schedule` | Jadwal alat dan trip |
| `/admin/catalog` | Katalog alat dan harga |
| `/admin/finance` | Arus kas dan laporan |
| `/admin/sign` | Halaman tanda tangan pelanggan (tanpa login) |
| `/admin/companion` | Layar pendamping untuk memindai QR |
| `/api/*` | Backend dashboard |

Semua halaman di bawah `/admin` butuh login, kecuali `/admin/login` dan `/admin/sign`. Penjaganya ada di `src/proxy.ts`. Alamat lama dashboard (`/catalog`, `/active-rentals`, dan seterusnya) dialihkan ke `/admin/...` di `next.config.ts`, supaya QR code di nota yang sudah tercetak tetap bisa dibuka.

## Susunan folder

```
src/
├─ app/
│  ├─ (site)/    Halaman landing, dengan layout dan globals.css sendiri.
│  ├─ admin/     Halaman dashboard, dengan layout dan globals.css sendiri.
│  ├─ api/       Backend: Google Sheets, Midtrans, WhatsApp, unggahan.
│  └─ global-not-found.tsx  Halaman 404 untuk alamat yang tidak dikenal.
├─ assets/       Gambar, dikelompokkan per bagian.
├─ components/   Komponen umum yang bisa dipakai di halaman mana pun.
│  ├─ ui/        Tombol, kolom isian, kalender, penghitung, dan sejenisnya.
│  ├─ layout/    Navbar melayang, footer, dan transisi halaman.
│  └─ providers/ Pemuat data yang tersimpan di browser.
├─ content/      Semua data: paket, alat, kontak, menu, tanya jawab.
├─ features/     Bagian halaman, dikelompokkan per fitur.
│  ├─ landing/   hero, packages, gear, reviews, car, quick-booking, ...
│  └─ booking/   builder, payment, ticket, dan shared (dipakai bersama).
├─ hooks/        useLang (bahasa) dan useBooking (isi pesanan).
├─ lib/          Fungsi murni: hitung harga, pesan WhatsApp, format tanggal dan rupiah.
├─ stores/       Data pesanan dan bahasa yang dipakai lintas halaman.
├─ types/        Tipe TypeScript.
└─ utils/        Hitungan pesanan dan tanda tangan untuk dashboard.
```

Komponen dashboard (`Navbar.tsx`, `OrderActionModal.tsx`, generator nota, dan lainnya) ada langsung di `src/components/`. Bot WhatsApp ada di `wa-server.js`.

Komponen yang dipakai di satu fitur ditaruh di folder fitur itu. Kalau mulai dipakai di dua tempat, pindahkan ke `features/booking/shared` atau `components/ui`.

## Yang sering diubah

| Mau mengubah | Buka |
| --- | --- |
| Harga, jadwal, nama paket | `src/content/packages.ts` |
| Harga dan stok alat | `src/content/gear.ts` |
| Nomor WhatsApp, email, alamat | `src/content/site.ts` |
| Tujuan mobil + driver | `src/content/car.ts` |
| Menu navbar | `src/content/navigation.ts` |
| Tanya jawab | `src/content/faq.ts` |
| Warna, font, titik ubah tata letak | `src/app/(site)/globals.css` bagian `@theme` |
| Logo | `src/assets/images/brand/` (gambar) dan `src/components/ui/logo.tsx` |
| Ikon tab browser | `src/app/icon.png` dan `src/app/apple-icon.png` |
| Rumus harga, isi pesan WhatsApp | `src/lib/booking.ts` |

Teks ditulis berpasangan, `loc("Indonesia", "Inggris")`, dan ditampilkan dengan `t(...)` dari `useLang()`.

## Animasi

| Kebutuhan | Pakai |
| --- | --- |
| Pindah halaman | `<PageTransition>` di `page.tsx`, arahnya lewat `transitionTypes` (`nav-forward` atau `nav-back`) |
| Ganti isi panel atau langkah | `<SmoothSwap id={...}>` |
| Buka-tutup | `<Collapse open={...}>` |

Semua animasi mati otomatis kalau pengunjung memilih "kurangi gerakan" di perangkatnya.

## Belum tersambung

Landing belum memakai backend dashboard. Cari `TODO` di folder `src` untuk daftar lengkapnya.

- **Pembayaran** masih simulasi dan selalu berhasil. Titik sambung ke Doku atau Midtrans ada di `src/lib/payment.ts`.
- **Kode booking** masih contoh (`MMT-0004`), nanti dibuat oleh server.
- **Pesanan** hanya tersimpan di tab browser pengunjung (sessionStorage), belum di database.
- **Harga, jadwal, stok, dan nomor WhatsApp** menunggu data asli dari klien.

## Sumber foto

Foto dari Unsplash: Rowan Heuvel, Zongnan Bao, Rahul Bhosale, Yulia Agnis, Andiko Baskoro, Ace Lang, Aang Irawan, Axel Bimashanda, Rewardy Fahmi, Satryatama, Jimmy Liu, said alamri, Jesse Gardner, Felix M. Dorn, Ali Kazal, Bulbul Ahmed, HEAD Accessories, iuliu illes, Daniel Lincoln, Alireza Shojaei, Clay Banks (jeep).

Foto Pajero Sport dari Wikimedia Commons (CC0), oleh Retired electrician: "Moscow, Mitsubishi Pajero Sport, Aug 2025 02.jpg". Fotonya dibalik supaya mobil menghadap kanan.
