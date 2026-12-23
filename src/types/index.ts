import type { StaticImageData } from "next/image";

export type Lang = "id" | "en";

/** Teks dua bahasa. Ditampilkan lewat `t()` dari `useLang()`. */
export type Localized = Record<Lang, string>;

export type PackageId = "ijen" | "baluran" | "pulau-merah" | "dua-hari";

/** Jenis alat yang punya gambar dan bentuk kartu sendiri di landing. */
export type GearKind =
  | "tent"
  | "sleeping-bag"
  | "backpack"
  | "jacket"
  | "headlamp"
  | "trekking-pole"
  | "gas-mask"
  | "stove";

/** ID alat dari katalog backend, dibuat dari nama barang (mis. "tenda-4p"). */
export type GearItemId = string;

export type GearBundleId = "ijen-kit" | "camping-kit";

/** Satu alat seperti yang dikirim server dari tab Catalog di Google Sheets. */
export interface CatalogGear {
  id: GearItemId;
  name: string;
  category: string;
  pricePerDay: number;
  /** Jumlah unit berstatus Tersedia */
  stock: number;
  /** Foto dari admin (/api/media/...). Tanpa ini, gambar dipilih dari nama alat. */
  photo?: string;
}

export type GearId = GearItemId | GearBundleId;

export interface TourPackage {
  id: PackageId;
  name: Localized;
  /** Nama tempat di kalimat "Saya mau ke …" */
  destination: Localized;
  /** Nama tempat di judul tiket "Sampai ketemu di …" */
  farewell: Localized;
  /** Kata besar di poster. "\n" berarti ganti baris. */
  posterWord: Localized;
  highlights: Localized;
  duration: Localized;
  /** Lama paket dalam hari, dipakai menghitung sewa alat tambahan. */
  days: number;
  pricePerPerson: number;
  itinerary: { time: string; activity: Localized }[];
  included: Localized;
  /** Jenis alat yang sudah termasuk harga paket. */
  includedGear: GearKind[];
  images: {
    /** Potongan gambar tanpa latar. Urutan pertama paling belakang. */
    poster: StaticImageData[];
    photo: StaticImageData;
    alt: Localized;
  };
  colors: {
    background: string;
    /** Teks biasa di atas warna latar */
    text: string;
    heading: string;
    posterWord: string;
  };
}

interface GearBase {
  name: Localized;
  pricePerDay: number;
  stock: number;
}

export interface GearItem extends GearBase {
  id: GearItemId;
  category: Localized;
  /** Kosong kalau nama barang tidak cocok dengan gambar mana pun. */
  kind?: GearKind;
  photo?: string;
}

export interface GearBundle extends GearBase {
  id: GearBundleId;
  description: Localized;
  saving: number;
  /** Gambar yang mewakili paket di daftar kecil */
  cover: StaticImageData;
}

/** Jumlah tiap alat di keranjang. Alat yang tidak dipilih tidak punya entri. */
export type Cart = Record<GearId, number>;

export type BookingMode = "tour" | "gear";

export type BookingStatus = "draft" | "waiting" | "paid";

/** Pesanan yang sudah tercatat di server: sewa alat di tab Orders, paket wisata di tab Bookings. */
export interface PlacedOrder {
  /** Kode booking dari server: RNT-... (sewa alat) atau TRP-... (paket wisata) */
  id: string;
  total: number;
  /** Sidik isi pesanan saat dibuat. Kalau isi pesanan berubah, pesanan ini tidak dipakai lagi. */
  key: string;
}

export interface Contact {
  name: string;
  phone: string;
  email: string;
  pickup: string;
  notes: string;
}

/** Data yang cukup untuk menghitung harga dan menyusun pesan. */
export interface BookingDraft {
  mode: BookingMode;
  packageId: PackageId;
  cart: Cart;
  /** Lama sewa alat */
  days: number;
  people: number;
  /** YYYY-MM-DD, kosong sebelum data di browser dimuat */
  date: string;
  contact: Contact;
}
