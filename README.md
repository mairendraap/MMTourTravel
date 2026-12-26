# MM Beau Journey Tour & Travel

Satu aplikasi Next.js berisi dua bagian:

- **Landing** di `/`: situs untuk pengunjung (paket wisata dan sewa alat hiking).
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

Dashboard dan API butuh file `.env.local` di akar proyek. File ini tidak ikut masuk git, jadi minta ke pemilik backend. Isinya:

| Variabel | Guna |
| --- | --- |
| `SPREADSHEET_ID` | ID Google Sheets yang jadi database (bagian URL di antara `/d/` dan `/edit`) |
| `GOOGLE_CLIENT_EMAIL`, `GOOGLE_PRIVATE_KEY` | Akun layanan Google. Spreadsheet harus dibagikan ke email ini sebagai Editor |
| `MIDTRANS_SERVER_KEY`, `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION` | Pembayaran QRIS |
| `NEXT_PUBLIC_BANK_*` | Opsional. Rekening cadangan kalau rekening di Isi Website belum diisi |
| `ADMIN_SESSION_SECRET` | Opsional. Kunci tanda tangan sesi admin; kalau kosong, diturunkan dari `GOOGLE_PRIVATE_KEY`. Menggantinya mengeluarkan semua admin |

Pengaturan Google ada di `src/lib/google-sheets.ts`. Kalau `GOOGLE_CLIENT_EMAIL` dan `GOOGLE_PRIVATE_KEY` kosong, backend memakai file kunci lama `mmtourandtravel-dashboard-*.json`.

Spreadsheet butuh tab Orders, Catalog, Schedule, Cashflow, Vouchers, Trips, Credentials, Bookings, dan Kuota. Tab Konten dibuat otomatis saat admin pertama kali menyimpan isi website. Tab `Cadangan Catalog 2026-12-26` berisi daftar alat lama yang sudah dikosongkan dari Catalog, dan tidak dibaca aplikasi. PIN login admin ada di Credentials (A2 dan B2).

Tanpa `.env.local` landing tetap jalan, tapi login admin dan `/api/*` akan gagal.

| Perintah | Guna |
| --- | --- |
| `npm run dev` | Next.js (port 3000) dan bot WhatsApp `wa-server.js` (port 3001) sekaligus |
| `npm run dev:web` | Next.js saja, tanpa bot WhatsApp |
| `npm run build` lalu `npm start` | Versi produksi |
| `npm run start:docker` | Yang dijalankan di dalam Docker (Next.js dan bot WhatsApp) |
| `npm run lint` | Cek gaya kode |
| `npm run typecheck` | Cek tipe TypeScript |

Di server, aplikasi dijalankan lewat `docker-compose.yml`, dan Caddy meneruskan mmbeaujourney.com ke sana.

### Deploy ke server

Di folder proyek di server, setelah `.env.local` berisi `SPREADSHEET_ID`, `GOOGLE_CLIENT_EMAIL`, dan `GOOGLE_PRIVATE_KEY`:

```bash
cp -r Invoices ../cadangan-invoices   # kalau foldernya ada
git fetch origin && git switch master && git pull
docker compose up -d --build
docker compose logs --tail 50 mmtourandtravel-dashboard
```

Image dibuat tanpa `.env.local`, jadi daftar alat di landing baru muncul sekitar satu menit setelah container menyala.

Foto KTP, wajah, bukti transfer, dan tanda tangan disimpan di folder `uploads/` (volume `uploads_data` di Docker), tidak ikut masuk git, dan hanya bisa dibuka admin yang login lewat `/uploads/...`. Server tanpa Docker yang masih punya foto di `public/uploads` perlu memindahkan isinya ke `uploads/` satu kali, sebelum menarik versi ini: file yang dulu dilacak git terhapus dari `public/uploads` saat `git pull`.

## Halaman

| Alamat | Isi |
| --- | --- |
| `/` | Landing page |
| `/pesan` | Atur pesanan dan isi data |
| `/pesan/pembayaran` | Bayar sewa alat |
| `/pesan/tiket` | Tiket dan status |
| `/cek-pesanan` | Buka tiket, cek status, dan bayar memakai kode booking (tanpa login) |
| `/admin/login` | Login staf dengan PIN |
| `/admin` | Ringkasan dashboard |
| `/admin/new-order` | Kasir: pesanan baru, foto KTP, voucher, QRIS, tanda tangan, nota |
| `/admin/active-rentals` | Sewa yang sedang jalan |
| `/admin/schedule` | Jadwal alat dan trip |
| `/admin/catalog` | Katalog alat, harga, dan voucher |
| `/admin/website` | Isi website: paket wisata, alat, paket alat, tempat ikonik, tanya jawab, rekening, kontak, ulasan |
| `/admin/finance` | Arus kas dan laporan |
| `/admin/trip-bookings` | Pesanan paket wisata: terima, tolak, tandai lunas, dan atur kuota pax |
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
│  ├─ landing/   hero, packages, gear, reviews, destinations, quick-booking, ...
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
| Paket wisata (tambah, ubah, sembunyikan, hapus) | `/admin/website` atau mode admin di landing. Isi awalnya di `src/content/packages.ts` |
| Daftar, harga, dan stok alat | Tab **Catalog** di Google Sheets (atau mode admin di landing, atau `/admin/catalog`). Landing ikut berubah paling lambat 60 detik |
| Foto alat dan paket bundel | Mode admin di landing. Gambar bawaan di `src/content/gear.ts` |
| Rekening transfer dan ulasan Google Maps | `/admin/website` atau mode admin di landing |
| Voucher | `/admin/catalog` |
| PIN admin | Tab **Credentials** di Google Sheets. Hanya ada satu PIN dengan satu tingkat akses |
| Nomor WhatsApp, email, alamat | `/admin/website` atau mode admin di landing (footer). Isi awalnya di `src/content/site.ts` |
| Slideshow tempat ikonik (foto, teks, jarak) | Mode admin di landing. Warna dan isi awal di `src/content/destinations.ts` |
| Menu navbar | `src/content/navigation.ts` |
| Tanya jawab | Mode admin di landing. Isi awalnya di `src/content/faq.ts` |
| Warna, font, titik ubah tata letak | `src/app/(site)/globals.css` bagian `@theme` |
| Logo | `src/assets/images/brand/` (gambar) dan `src/components/ui/logo.tsx` |
| Ikon tab browser | `src/app/icon.png` dan `src/app/apple-icon.png` |
| Rumus harga, isi pesan WhatsApp | `src/lib/booking.ts` |

Teks ditulis berpasangan, `loc("Indonesia", "Inggris")`, dan ditampilkan dengan `t(...)` dari `useLang()`.

## Mode admin di landing

1. Klik ikon gembok di navbar, lalu masukkan PIN yang sama dengan dashboard. Sesinya juga sama, jadi sekali masuk berlaku untuk `/admin`.
2. Bilah *Mode admin* muncul di atas dan tiap bagian mendapat tombol edit: paket wisata, alat, paket alat, tempat ikonik, tanya jawab, ulasan, rekening, dan kontak. Isi yang sama bisa diubah dari dashboard di `/admin/website`.
3. *Lihat hasil* menampilkan halaman seperti yang dilihat pengunjung. *Keluar* mengakhiri sesi.

Perubahan alat ditulis ke tab **Catalog**, yang lain ke tab **Konten** (kolom Bagian, ID, Isian, Indonesia, Inggris). Bagian yang belum pernah diedit memakai isi awal di `src/content/`. Foto disimpan di `uploads/site` dan dibuka lewat `/api/media/...`.

Alat yang sedang disewa atau dipesan tidak bisa dihapus. Yang disembunyikan tidak tampil di halaman pengunjung, tapi datanya masih ada di sumber halaman, jadi jangan menaruh hal rahasia di sana. Teks hero masih diubah lewat kode.

Kodenya ada di `src/features/admin/` (tampilan), `src/lib/content/` dan `src/lib/catalog/edit-catalog.ts` (penyimpanan), dan `src/app/api/admin/`.

## Keamanan

- Sesi admin berupa cookie `httpOnly` bertanda tangan yang berlaku 7 hari (`src/lib/admin-session.ts`). Diperiksa di `src/proxy.ts` dan lagi di setiap API admin lewat `denyUnlessAdmin()`. **API admin baru wajib memanggilnya di baris pertama.**
- PIN salah 5 kali dalam 15 menit memblokir sementara alamat IP itu.
- Teks dari pengunjung dibersihkan dengan `cleanText()` sebelum masuk Google Sheets, supaya tidak terbaca sebagai rumus.
- Data pelanggan (`uploads/`, `Invoices/`) dan `.env.local` tidak boleh masuk git atau image Docker.
- Port 3001 (bot WhatsApp) hanya bisa dibuka dari komputer server sendiri.

## Animasi

| Kebutuhan | Pakai |
| --- | --- |
| Pindah halaman | `<PageTransition>` di `page.tsx`, arahnya lewat `transitionTypes` (`nav-forward` atau `nav-back`) |
| Ganti isi panel atau langkah | `<SmoothSwap id={...}>` |
| Buka-tutup | `<Collapse open={...}>` |

Semua animasi mati otomatis kalau pengunjung memilih "kurangi gerakan" di perangkatnya.

## Sewa alat: dari katalog sampai bayar

Bagian sewa alat di landing sudah memakai backend dashboard.

1. **Katalog.** Landing membaca tab Catalog (`src/lib/catalog/sheet-catalog.ts`). Satu baris = satu unit. Baris dengan nama sama digabung, dan stok = jumlah baris berstatus Tersedia (atau angka di kolom E). Gambar dipilih dari nama alat. Kolom F (Foto) berisi foto yang diunggah admin dan didahulukan dari gambar bawaan.
2. **Pesanan.** Di halaman bayar, tombol "Pesan" memanggil `POST /api/booking/gear`. Harga dihitung ulang di server dari katalog, lalu pesanan dicatat lewat logika kasir dashboard (`/api/order`): baris Orders berstatus Book, jadwal di Schedule, dan unit di Catalog jadi Book. Kodenya acak dengan awalan `RNT-` yang sama dengan dashboard, jadi QR di nota tetap terbaca.
3. **Bayar.** `POST /api/cek-pesanan/bayar` menyiapkan QRIS Midtrans atau rekening transfer. Nominal selalu diambil dari sheet.
4. **Status.** Selama QR tampil, `GET /api/booking/status` bertanya ke Midtrans setiap 6 detik tanpa membaca sheet (batas Google 60 pembacaan per menit). Webhook `/api/webhook/midtrans` tetap jalan. Tiap transaksi dicatat sekali di Cashflow dengan ID Midtrans-nya. Pembayaran yang kurang dicatat sebagai DP, dan yang dobel atau untuk trip yang sudah batal diberi keterangan "perlu dikembalikan".
5. **QR.** Satu pesanan hanya punya satu QR yang bisa dibayar (`chargeQris`), berlaku 15 menit. QRIS di kasir memakai `src/components/CashierQris.tsx`.

QRIS baru aktif setelah `MIDTRANS_SERVER_KEY` dan `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` diisi. Selama masih `isi_...`, landing menyarankan transfer. Selama kuncinya sandbox, halaman bayar menampilkan tanda "Mode uji coba"; coba bayar di https://simulator.sandbox.midtrans.com/v2/qris/index dengan alamat gambar QR-nya. Transfer dikonfirmasi admin lewat tombol *Transfer Sudah Masuk* di detail pesanan (`/admin`, `PATCH /api/admin/gear-orders`): kolom M jadi Lunas dan pelunasannya dicatat di Cashflow.

## Paket wisata: pesan dulu, bayar setelah dikonfirmasi

1. **Pilih paket dan tanggal.** Kalender mencoret tanggal yang sudah penuh. Kuota diatur admin di tab **Kuota** (`/admin/trip-bookings`): per bulan (`2026-12`) atau per tanggal (`2026-12-28`), untuk satu paket atau `semua` paket. Kalau tidak ada kuota, tanggal selalu terbuka.
2. **Kirim pesanan.** `POST /api/tour/booking` menghitung ulang harga di server, mengecek kuota, lalu mencatat baris di tab **Bookings** dengan kode `TRP-XXXXXX` dan status *Menunggu konfirmasi*. Pengunjung langsung melihat kodenya di halaman tiket dan bisa mengirimnya ke WhatsApp admin.
3. **Admin konfirmasi** di `/admin/trip-bookings`: *Terima* (jadi *Belum bayar*) atau *Tolak* (jadi *Ditolak*, dengan alasan). Setelah itu admin bisa langsung membuka WhatsApp pelanggan dengan pesan yang sudah terisi.
4. **Cek pesanan.** Di `/cek-pesanan` pelanggan memasukkan kode booking. Kalau sudah diterima, bagian bayar muncul: QRIS Midtrans atau transfer.
5. **Lunas.** QRIS tercatat otomatis (cek ke Midtrans dan webhook). Transfer ditandai admin lewat tombol *Transfer masuk*. Pelunasan juga dicatat di Cashflow.

Pesanan yang menunggu konfirmasi, belum bayar, dan lunas ikut menghitung kuota. Alat tambahan di paket wisata hanya dicatat sebagai teks, tidak memesan unit katalog.

## Tiket tanpa login

Pelanggan tidak punya akun. Kode booking (`TRP-...` atau `RNT-...`) tampil begitu pesanan dibuat, dengan tombol salin. Di `/cek-pesanan` kode itu saja sudah membuka tiketnya: status, tombol bayar, dan tiket lunas untuk ditunjukkan. Tautan `/cek-pesanan?kode=...` langsung membuka tiket.

Karena kode adalah satu-satunya kunci, kode dari website dibuat acak (`src/lib/booking-code.ts`) dan 15 kode salah dalam 10 menit memblokir sementara alamat IP itu. Kode dari kasir (`RNT-1234567-2612`) berupa angka yang bisa ditebak, jadi nama di tiketnya disamarkan.

Browser mengingat kode terakhir (`src/lib/saved-lookup.ts`), jadi di kunjungan berikutnya isiannya sudah terisi.

## Uang dan stok sewa alat

- Lama sewa dihitung per 24 jam (`calculateDays` di `src/utils/order-utils.ts`), minimal 1 hari. Dipakai di landing, kasir, dan nota.
- Sudah dibayar dan sisa tagihan hanya dihitung di `parseOrderItems`. Jangan menulis rumus baru di komponen.
- Semua penulisan pesanan lewat antrean `inTurn` (`src/lib/in-turn.ts`), supaya dua pesanan bersamaan tidak mendapat unit yang sama. Antrean ini ada di memori, jadi aplikasi harus jalan sebagai satu proses.

## Belum tersambung

Cari `TODO` di folder `src` untuk daftar lengkapnya.

- **Pemberitahuan ke pelanggan** masih manual lewat tautan WhatsApp dari dashboard, belum lewat bot.
- **Batas permintaan** (rate limit) API pesanan dan cek pesanan disimpan di memori server, jadi ter-reset saat server mulai ulang.
- **Paket bundel alat** isinya bisa diedit, tapi saat dipesan bundel dicatat sebagai item khusus tanpa unit katalog.
- **Ketersediaan** dihitung dari status unit saat ini, belum per tanggal.
- **Nomor rekening** diisi lewat `/admin/website`. Selama kosong, pilihan transfer mengarahkan pelanggan ke WhatsApp.
- **Kunci Midtrans** masih sandbox. Jangan buka website untuk pelanggan dengan kunci ini: siapa pun bisa menandai pesanannya Lunas gratis lewat simulator Midtrans. Untuk uang sungguhan, isi kunci Production, ubah `MIDTRANS_IS_PRODUCTION` jadi `true`, lalu build ulang. Di dashboard Midtrans, isi *Payment Notification URL* dengan `https://<domain>/api/webhook/midtrans`.
- **Jadwal, harga paket wisata, dan nomor WhatsApp** menunggu data asli dari klien. Jarak dan tips di slideshow tempat ikonik juga perlu dicek klien.

## Sumber foto

Foto tempat ikonik di `src/assets/images/destinations/` dari klien. Sisanya dari Unsplash: Rowan Heuvel, Zongnan Bao, Rahul Bhosale, Yulia Agnis, Andiko Baskoro, Ace Lang, Aang Irawan, Axel Bimashanda, Rewardy Fahmi, Satryatama, Jimmy Liu, said alamri, Jesse Gardner, Felix M. Dorn, Ali Kazal, Bulbul Ahmed, HEAD Accessories, iuliu illes, Daniel Lincoln, Alireza Shojaei, Clay Banks (jeep).
