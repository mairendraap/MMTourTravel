import { loc } from "@/lib/localized";

/** Identitas usaha. Kontak di sini adalah bawaan, admin bisa menggantinya dari landing. Komponen memakai `useContent().contact`. */
export const site = {
  name: "MM Tour Banyuwangi",
  description: loc(
    "Open trip Ijen, Baluran, dan Pulau Merah, serta sewa alat hiking di Banyuwangi.",
    "Ijen, Baluran and Red Island trips, and hiking gear rental in Banyuwangi.",
  ),
  // TODO: pastikan nomor ini ke klien. Di Google Maps tertulis 0821-3255-5775.
  whatsapp: { number: "6285642310000", label: "+62 856-4231-0000" },
  whatsappTrip: { number: "6282333370707", label: "+62 823-3337-0707" },
  email: "mmtourbanyuwangi@gmail.com",
  address: "Blok B4, Watubuncul, Boyolangu, Kec. Giri, Banyuwangi 68424",
  /** Nama di kolom tanda tangan nota */
  signer: "Admin MM Tour and Travel",
  mapsUrl: "https://www.google.com/maps/search/MM+Rent+Hiking+Banyuwangi",
  /** Ringkasan ulasan di Google Maps */
  review: {
    count: 34,
    rating: "4,9",
    quote: loc(
      "Driver amanah dan mobil bersih wangi.. jangan di ragukan lagi.",
      "Trustworthy driver and a clean, fresh car. No doubt about it.",
    ),
  },
  /** Ringkasan perusahaan / pengenalan Banyuwangi di bawah hero */
  summary: {
    eyebrow: loc("Tentang MM Tour & Banyuwangi", "About MM Tour & Banyuwangi"),
    title: loc(
      "Dari kawah api biru sampai pasir putih di ujung timur Jawa.",
      "From blue-fire craters to white-sand shores at Java's eastern edge.",
    ),
    body: loc(
      "Banyuwangi menyimpan savana, kawah belerang, hutan trembesi, hingga laut sebening kaca dalam satu kabupaten. MM Beau Journey Tour & Travel menemani perjalanan Anda dengan armada terawat, pemandu lokal berpengalaman, serta penyewaan perlengkapan gunung yang lengkap.",
      "Banyuwangi brings together savannas, volcanic craters, ancient rain-tree forests, and crystal-clear seas in one region. MM Beau Journey Tour & Travel takes you there with well-maintained vehicles, experienced local guides, and complete hiking gear rental.",
    ),
  },
};

