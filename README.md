# MM Tour Banyuwangi

Situs paket wisata dan sewa alat hiking. Dibuat dengan Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, dan Zustand.

## Menjalankan

Butuh Node.js 20.9 atau lebih baru.

```bash
npm install
npm run dev
```

Buka http://localhost:3001

| Perintah | Guna |
| --- | --- |
| `npm run dev` | Server pengembangan |
| `npm run build` lalu `npm start` | Versi produksi |
| `npm run lint` | Cek gaya kode |
| `npm run typecheck` | Cek tipe TypeScript |

## Halaman

| Alamat | Isi |
| --- | --- |
| `/` | Landing page |
| `/pesan` | Atur pesanan dan isi data |
| `/pesan/pembayaran` | Pilih cara bayar |
| `/pesan/tiket` | Tiket dan status |

## Susunan folder

```
src/
├─ app/          Alamat halaman saja. Isinya tinggal memanggil komponen dari features/.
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
└─ types/        Tipe TypeScript.
```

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
| Warna, font, titik ubah tata letak | `src/app/globals.css` bagian `@theme` |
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

Cari `TODO` di folder `src` untuk daftar lengkapnya.

- **Pembayaran** masih simulasi dan selalu berhasil. Titik sambung ke Doku atau Midtrans ada di `src/lib/payment.ts`.
- **Kode booking** masih contoh (`MMT-0004`), nanti dibuat oleh server.
- **Pesanan** hanya tersimpan di tab browser pengunjung (sessionStorage), belum di database.
- **Harga, jadwal, stok, dan nomor WhatsApp** menunggu data asli dari klien.

## Sumber foto

Foto dari Unsplash: Rowan Heuvel, Zongnan Bao, Rahul Bhosale, Yulia Agnis, Andiko Baskoro, Ace Lang, Aang Irawan, Axel Bimashanda, Rewardy Fahmi, Satryatama, Jimmy Liu, said alamri, Jesse Gardner, Felix M. Dorn, Ali Kazal, Bulbul Ahmed, HEAD Accessories, iuliu illes, Daniel Lincoln, Alireza Shojaei, Clay Banks (jeep).

Foto Pajero Sport dari Wikimedia Commons (CC0), oleh Retired electrician: "Moscow, Mitsubishi Pajero Sport, Aug 2025 02.jpg". Fotonya dibalik supaya mobil menghadap kanan.
