import type { CatalogGear, Localized } from "@/types";

/** Bagian berupa daftar: isinya bisa ditambah, disembunyikan, dan dihapus. */
export const LISTS = {
  package: { prefix: "paket", max: 8, min: 1 },
  bundle: { prefix: "bundel", max: 8, min: 0 },
  destination: { prefix: "tempat", max: 6, min: 1 },
} as const;

export type ListSection = keyof typeof LISTS;
export const isListSection = (section: ContentSection): section is ListSection => section in LISTS;

/**
 * Isi landing yang bisa diubah admin, selain alat sewa (alat ada di tab Catalog).
 * Daftar ini dipakai bersama oleh formulir edit, pemeriksaan di server, dan tab Konten di spreadsheet.
 */
export type ContentSection = "package" | "bundle" | "destination" | "faq" | "contact" | "review" | "bank" | "summary";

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
  | "photo"
  /** Nilai ulasan, 1,0 sampai 5,0 */
  | "rating"
  /** Nomor rekening, minimal 6 angka */
  | "account"
  /** Tampil atau disembunyikan dari pengunjung */
  | "visible";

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

const visible: ContentField = {
  key: "visible",
  label: "Tampil di web",
  kind: "visible",
  max: 0,
  hint: "Kalau dimatikan, hanya admin yang melihatnya.",
};

export const contentSpecs: Record<ContentSection, ContentSpec> = {
  package: {
    label: "Paket wisata",
    fields: [
      visible,
      { key: "photo", label: "Foto poster", kind: "photo", max: 0, hint: "Foto tegak paling pas. Tanpa foto, paket bawaan memakai gambar aslinya." },
      { key: "name", label: "Nama paket", kind: "text", max: 60 },
      { key: "posterWord", label: "Tulisan besar di poster", kind: "text", max: 16 },
      { key: "destination", label: "Tujuan", kind: "text", max: 24, hint: "Dipakai di kalimat \"Saya mau ke …\"." },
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
      visible,
      { key: "photo", label: "Foto", kind: "photo", max: 0 },
      { key: "name", label: "Nama paket", kind: "text", max: 40 },
      { key: "price", label: "Harga per hari", kind: "rupiah", min: 1000, max: 100_000_000 },
      { key: "saving", label: "Hemat per hari", kind: "rupiah", min: 0, max: 100_000_000 },
      { key: "stock", label: "Jumlah paket tersedia", kind: "number", min: 0, max: 100, hint: "Tidak berkurang sendiri. Kurangi saat paketnya sedang disewa." },
      { key: "description", label: "Isi paket", kind: "longtext", max: 200 },
    ],
  },
  destination: {
    label: "Tempat ikonik",
    fields: [
      visible,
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
      { key: "whatsapp", label: "Nomor WhatsApp", kind: "phone", max: 15, hint: "Dipakai untuk sewa alat dan kontak umum." },
      { key: "whatsappTrip", label: "Nomor WhatsApp Agen Trip", kind: "phone", max: 15, hint: "Dipakai untuk semua tombol WhatsApp pesanan paket wisata (trip)." },
      { key: "email", label: "Email", kind: "email", max: 120 },
      { key: "address", label: "Alamat", kind: "plain", max: 200 },
      { key: "mapsUrl", label: "Link Google Maps", kind: "url", max: 500 },
      { key: "signer", label: "Penanda tangan nota", kind: "plain", max: 60, hint: "Nama di kolom tanda tangan nota sewa." },
    ],
  },
  review: {
    label: "Ulasan Google",
    fields: [
      {
        key: "widgetUrl",
        label: "Link Google Review / Widget",
        kind: "url",
        max: 500,
        hint: "Masukkan link Google Maps tempat usaha Anda atau link embed widget Google Reviews (Elfsight/Trustindex/Featurable).",
      },
    ],
  },
  bank: {
    label: "Rekening",
    fields: [
      { key: "bank", label: "Nama bank", kind: "plain", max: 40 },
      { key: "number", label: "Nomor rekening", kind: "account", max: 30, hint: "Tampil ke pelanggan yang memilih bayar lewat transfer." },
      { key: "owner", label: "Atas nama", kind: "plain", max: 80 },
    ],
  },
  summary: {
    label: "Ringkasan perusahaan/tour",
    fields: [
      { key: "body", label: "Ringkasan", kind: "longtext", max: 600 },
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
