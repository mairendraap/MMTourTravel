import { loc } from "@/lib/localized";

/** Identitas usaha. Ubah kontak di sini, semua halaman ikut berubah. */
export const site = {
  name: "MM Tour Banyuwangi",
  description: loc(
    "Open trip Ijen, Baluran, dan Pulau Merah, sewa alat hiking, serta mobil dengan driver di Banyuwangi.",
    "Ijen, Baluran and Red Island trips, hiking gear rental, and cars with a driver in Banyuwangi.",
  ),
  // TODO: pastikan nomor ini ke klien. Di Google Maps tertulis 0821-3255-5775.
  whatsapp: { number: "6285642310000", label: "+62 856-4231-0000" },
  email: "mmtourbanyuwangi@gmail.com",
  address: "Blok B4, Watubuncul, Boyolangu, Kec. Giri, Banyuwangi 68424",
  mapsUrl: "https://www.google.com/maps/search/MM+Rent+Hiking+Banyuwangi",
};

/** TODO: ganti dengan kode dari server setelah backend ada. */
export const SAMPLE_BOOKING_CODE = "MMT-0004";
