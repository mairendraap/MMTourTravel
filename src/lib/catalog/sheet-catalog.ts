import { google } from "googleapis";
import { unstable_cache } from "next/cache";
import { getSpreadsheetId, googleCredentials } from "@/lib/google-sheets";
import type { CatalogGear } from "@/types";

/** Tag cache katalog. Panggil revalidateTag(CATALOG_TAG, "max") setelah katalog atau stok berubah. */
export const CATALOG_TAG = "catalog";

const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "alat";

/**
 * Kolom E (Stok_Tersedia) berisi status yang ditulis dashboard: Tersedia, Disewa, Book, Maintenance.
 * Satu baris "Tersedia" dihitung satu unit. Angka juga diterima, misalnya 5 berarti lima unit.
 */
const unitsFrom = (status: string) => {
  const value = status.trim();
  if (/^\d+$/.test(value)) return Number(value);
  return value.toLowerCase() === "tersedia" ? 1 : 0;
};

/** Satu baris di tab Catalog yang masih bisa disewa. */
export interface CatalogUnit {
  /** Item_ID di kolom A, dipakai dashboard untuk jadwal dan status */
  catalogId: string;
  available: number;
}

/** Alat beserta baris-baris unitnya. Hanya untuk server, unit tidak dikirim ke browser. */
export interface CatalogProduct extends CatalogGear {
  units: CatalogUnit[];
}

/** Membaca tab Catalog langsung tanpa cache. Pakai ini saat stok harus pasti, misalnya waktu membuat pesanan. */
export async function readCatalog(): Promise<CatalogProduct[]> {
  const sheets = google.sheets({
    version: "v4",
    auth: new google.auth.GoogleAuth({
      ...googleCredentials(),
      scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
    }),
  });

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: getSpreadsheetId(),
    range: "Catalog!A:E",
  });

  const rows = res.data.values ?? [];
  const isHeader = (row: string[]) => /id/i.test(row[0] ?? "") && /kategori|nama/i.test(row.join(" "));
  const dataRows = rows.length > 0 && isHeader(rows[0]) ? rows.slice(1) : rows;

  // Baris dengan nama yang sama digabung jadi satu alat, unitnya dijumlahkan.
  const byName = new Map<string, CatalogProduct>();
  for (const [catalogId = "", category = "", name = "", price = "", status = ""] of dataRows) {
    const cleanName = String(name).trim();
    if (!cleanName) continue;

    const key = cleanName.toLowerCase().replace(/\s+/g, " ");
    const units = unitsFrom(String(status));
    const unit = { catalogId: String(catalogId).trim(), available: units };
    const existing = byName.get(key);
    if (existing) {
      existing.stock += units;
      existing.units.push(unit);
      continue;
    }

    byName.set(key, {
      id: slugify(cleanName),
      name: cleanName,
      category: String(category).trim(),
      pricePerDay: Number(String(price).replace(/[^0-9]/g, "")) || 0,
      stock: units,
      units: [unit],
    });
  }

  // ID dari nama bisa bertabrakan setelah disederhanakan, misalnya "Tenda 4P" dan "Tenda-4P".
  const seen = new Map<string, number>();
  return [...byName.values()].map((gear) => {
    const count = (seen.get(gear.id) ?? 0) + 1;
    seen.set(gear.id, count);
    return count === 1 ? gear : { ...gear, id: `${gear.id}-${count}` };
  });
}

/**
 * Katalog alat untuk landing, hanya kolom yang aman ditampilkan ke publik.
 * Disimpan di cache 60 detik supaya tidak membaca Google Sheets di setiap kunjungan.
 */
const cachedPublicCatalog = unstable_cache(
  async (): Promise<CatalogGear[]> => {
    // Hanya kolom publik. Item_ID tiap unit tetap di server.
    // Kalau gagal, errornya dilempar supaya kegagalan tidak ikut tersimpan di cache.
    const products = await readCatalog();
    return products.map(({ id, name, category, pricePerDay, stock }) => ({ id, name, category, pricePerDay, stock }));
  },
  ["public-catalog"],
  { revalidate: 60, tags: [CATALOG_TAG] },
);

/** Katalog terakhir yang berhasil dibaca, dipakai saat Google Sheets sedang gagal (misalnya kena batas kuota). */
let lastGoodCatalog: CatalogGear[] = [];

export async function getPublicCatalog(): Promise<CatalogGear[]> {
  try {
    lastGoodCatalog = await cachedPublicCatalog();
  } catch (error) {
    console.error("Gagal membaca katalog dari Google Sheets, memakai data terakhir:", error);
  }
  return lastGoodCatalog;
}
