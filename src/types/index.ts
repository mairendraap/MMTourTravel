import type { StaticImageData } from "next/image";

export type Lang = "id" | "en";

/** Teks dua bahasa. Ditampilkan lewat `t()` dari `useLang()`. */
export type Localized = Record<Lang, string>;

export type PackageId = "ijen" | "baluran" | "pulau-merah" | "dua-hari";

export type GearItemId =
  | "tent"
  | "sleeping-bag"
  | "backpack"
  | "jacket"
  | "headlamp"
  | "trekking-pole"
  | "gas-mask"
  | "stove";

export type GearBundleId = "ijen-kit" | "camping-kit";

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
  /** Alat yang sudah termasuk harga paket. */
  includedGear: GearItemId[];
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
  image: StaticImageData;
  alt: Localized;
}

export interface GearBundle extends GearBase {
  id: GearBundleId;
  description: Localized;
  saving: number;
  /** Gambar yang mewakili paket di daftar kecil */
  cover: StaticImageData;
}

export type Cart = Partial<Record<GearId, number>>;

export type BookingMode = "tour" | "gear";

export type BookingStatus = "draft" | "waiting" | "paid";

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
