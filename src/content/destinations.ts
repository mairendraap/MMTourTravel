import type { StaticImageData } from "next/image";
import savannaPhoto from "@/assets/images/hero/savanna.jpg";
import pulauMerahPhoto from "@/assets/images/packages/pulau-merah-photo.jpg";
import djawatanPhoto from "@/assets/images/sections/djawatan-cart.jpg";
import { loc } from "@/lib/localized";
import type { Localized } from "@/types";

export interface Destination {
  id: string;
  name: Localized;
  /** Alamat /api/media/... kalau fotonya diganti admin */
  photo: StaticImageData | string;
  alt: Localized;
  /** Bagian foto yang harus tetap terlihat saat dipotong, ditulis seperti object-position. */
  focus: string;
  /** Sisi papan nama di layar lebar. Pilih sisi yang kosong di foto. */
  signSide: "left" | "right";
  /** Warna papan nama dan kartu. `accent` untuk titik dan garis rute. */
  colors: { background: string; text: string; accent: string };
  /** Isi kartu. Panjangnya dibuat mirip antar tempat supaya tinggi kartu tetap. */
  headline: Localized;
  story: Localized;
  tip: Localized;
  /** Perkiraan jarak dari kota Banyuwangi, tampil di patok kilometer. */
  distanceKm: number;
}

/** Slideshow tempat ikonik di landing. Teks dan fotonya bisa diganti admin. Urutannya sama dengan urutan tampil. */
// TODO: minta klien memeriksa jarak dan waktu terbaik.
export const destinations: Destination[] = [
  {
    id: "djawatan",
    name: loc("Djawatan", "Djawatan"),
    photo: djawatanPhoto,
    alt: loc("Dokar di bawah pohon trembesi Djawatan", "A horse cart under the Djawatan rain trees"),
    focus: "82% 85%",
    signSide: "left",
    colors: { background: "var(--color-forest)", text: "#ffffff", accent: "var(--color-cream)" },
    headline: loc("Jalan santai di bawah raksasa", "Wander beneath the giants"),
    story: loc(
      "Trembesi tua di sini dahannya saling peluk di atas kepala. Naik dokar, dongak terus, leher pegal sedikit tidak apa-apa.",
      "These old rain trees hug each other high overhead. Hop on a horse cart and keep looking up. A stiff neck is worth it.",
    ),
    tip: loc("Datang pagi, waktu cahaya menyelip di sela dahan.", "Come early, when light slips through the branches."),
    distanceKm: 35,
  },
  {
    id: "baluran",
    name: loc("Baluran", "Baluran"),
    photo: savannaPhoto,
    alt: loc("Pohon tunggal di savana Baluran", "A lone tree on the Baluran savanna"),
    focus: "86% 100%",
    signSide: "left",
    colors: { background: "var(--color-sunrise)", text: "var(--color-ink)", accent: "var(--color-ink)" },
    headline: loc("Afrika? Bukan, ini masih Jawa!", "Africa? Nope, this is still Java!"),
    story: loc(
      "Savana Bekol terbentang sampai kaki gunung. Buka jendela, jalan pelan, siapa tahu ada rusa atau merak numpang lewat.",
      "The Bekol savanna rolls out to the foot of the mountain. Windows down, go slow: a deer or a peacock may stroll by.",
    ),
    tip: loc("Paling cantik pas kemarau, waktu rumputnya menguning.", "Prettiest in the dry season, when the grass turns gold."),
    distanceKm: 45,
  },
  {
    id: "pulau-merah",
    name: loc("Pulau Merah", "Red Island"),
    photo: pulauMerahPhoto,
    alt: loc("Bukit Pulau Merah di tepi pantai", "Red Island hill by the beach"),
    focus: "16% 75%",
    signSide: "right",
    colors: { background: "var(--color-ocean)", text: "#ffffff", accent: "var(--color-cream)" },
    headline: loc("Kejar senjanya sampai dapat", "Chase that sunset all the way"),
    story: loc(
      "Lepas sandal, lari ke pasir basah. Waktu air surut, langit sorenya pindah ke bawah kaki, lengkap dengan awannya.",
      "Kick off your sandals and run for the wet sand. At low tide the evening sky ends up under your feet, clouds and all.",
    ),
    tip: loc("Tiba sebelum jam empat, lalu tunggu langit berubah.", "Get there before four, then watch the sky change."),
    distanceKm: 70,
  },
];
