import type { CatalogGear, Localized } from "@/types";

/**
 * Isi landing yang bisa diubah admin, selain alat sewa (alat ada di tab Catalog).
 * Daftar ini dipakai bersama oleh formulir edit, pemeriksaan di server, dan tab Konten di spreadsheet.
 */
export type ContentSection = "package" | "bundle" | "destination" | "faq" | "contact";

export type FieldKind =
  /** Teks dua bahasa */
  | "text"
  /** Teks dua bahasa yang panjang */
  | "longtext"
  /** Satu teks untuk semua bahasa */
  | "plain"
  | "phone"
  | "email"
  | "url"
  | "number"
  | "rupiah"
  /** Satu baris per kegiatan: "00.30 Dijemput di penginapan" */
  | "schedule"
  | "photo";

export interface ContentField {
  key: string;
  /** Judul isian di formulir dan di kolom Isian pada tab Konten */
  label: string;
  kind: FieldKind;
  /** Panjang teks atau angka terbesar */
  max: number;
  min?: number;
  hint?: string;
}

export interface ContentSpec {
  /** Nama bagian di kolom Bagian pada tab Konten */
  label: string;
  fields: ContentField[];
}

export const contentSpecs: Record<ContentSection, ContentSpec> = {
  package: {
    label: "Paket wisata",
    fields: [
      { key: "name", label: "Nama paket", kind: "text", max: 60 },
      { key: "price", label: "Harga per orang", kind: "rupiah", min: 1000, max: 100_000_000 },
      { key: "highlights", label: "Ringkasan", kind: "text", max: 120 },
      { key: "duration", label: "Durasi", kind: "text", max: 60 },
      { key: "days", label: "Lama paket (hari)", kind: "number", min: 1, max: 14, hint: "Untuk menghitung sewa alat tambahan." },
      { key: "itinerary", label: "Jadwal", kind: "schedule", max: 90 },
      { key: "included", label: "Sudah termasuk", kind: "longtext", max: 300 },
    ],
  },
  bundle: {
    label: "Paket alat",
    fields: [
      { key: "name", label: "Nama paket", kind: "text", max: 40 },
      { key: "price", label: "Harga per hari", kind: "rupiah", min: 1000, max: 100_000_000 },
      { key: "saving", label: "Hemat per hari", kind: "rupiah", min: 0, max: 100_000_000 },
      { key: "stock", label: "Jumlah paket tersedia", kind: "number", min: 0, max: 100 },
      { key: "description", label: "Isi paket", kind: "longtext", max: 200 },
    ],
  },
  destination: {
    label: "Tempat ikonik",
    fields: [
      { key: "photo", label: "Foto", kind: "photo", max: 0 },
      { key: "name", label: "Nama tempat", kind: "text", max: 24 },
      { key: "headline", label: "Judul", kind: "text", max: 60 },
      { key: "story", label: "Cerita", kind: "longtext", max: 260 },
      { key: "tip", label: "Saran", kind: "text", max: 120 },
      { key: "distance", label: "Jarak dari Banyuwangi (km)", kind: "number", min: 1, max: 999 },
    ],
  },
  faq: {
    label: "Tanya jawab",
    fields: [
      { key: "question", label: "Pertanyaan", kind: "text", max: 120 },
      { key: "answer", label: "Jawaban", kind: "longtext", max: 600 },
    ],
  },
  contact: {
    label: "Kontak",
    fields: [
      { key: "whatsapp", label: "Nomor WhatsApp", kind: "phone", max: 15, hint: "Semua tombol WhatsApp di web memakai nomor ini." },
      { key: "email", label: "Email", kind: "email", max: 120 },
      { key: "address", label: "Alamat", kind: "plain", max: 200 },
      { key: "mapsUrl", label: "Link Google Maps", kind: "url", max: 500 },
    ],
  },
};

/** Isi satu bagian dalam bentuk teks. Isian yang tidak dua bahasa hanya memakai `id`. */
export type ContentValues = Record<string, Localized>;

/** Satu baris di tab Konten: Bagian, ID, Isian, Indonesia, Inggris. */
export type ContentRow = [section: string, id: string, field: string, indonesian: string, english: string];

export const isBilingual = (kind: FieldKind) => kind === "text" || kind === "longtext" || kind === "schedule";

/** Foto yang diunggah admin. Bentuk lain ditolak supaya tidak ada gambar dari situs luar. */
export const isMediaUrl = (value: string) => /^\/api\/media\/[a-z0-9-]+\.(webp|jpg|png)$/.test(value);

/** "00.30 Dijemput di penginapan" menjadi jam dan kegiatannya. */
export const parseScheduleLine = (line: string) => {
  const [, hour, minute, activity] = /^\s*(\d{1,2})[.:](\d{2})\s+(.+?)\s*$/.exec(line) ?? [];
  return activity ? { time: `${hour.padStart(2, "0")}.${minute}`, activity } : null;
};

/** Yang dikirim server ke browser. */
export interface ContentSource {
  catalog: CatalogGear[];
  rows: ContentRow[];
}
