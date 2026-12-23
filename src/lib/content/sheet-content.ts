import { unstable_cache } from "next/cache";
import { getSpreadsheetId, sheetsApi } from "@/lib/google-sheets";
import { contentSpecs, type ContentRow, type ContentSection, type ContentValues } from "./fields";
import { buildContent } from "./site-content";

/** Tag cache isi landing dari tab Konten. */
export const CONTENT_TAG = "content";

const TAB = "Konten";
const HEADER: ContentRow = ["Bagian", "ID", "Isian", "Indonesia", "Inggris"];

/** Tab Konten baru dibuat saat admin menyimpan untuk pertama kali. */
const isMissingTab = (error: unknown) => error instanceof Error && error.message.includes("Unable to parse range");

/** Membaca tab Konten langsung tanpa cache. */
export async function readContentRows(): Promise<ContentRow[]> {
  try {
    const res = await sheetsApi().spreadsheets.values.get({ spreadsheetId: getSpreadsheetId(), range: `${TAB}!A2:E` });
    return (res.data.values ?? [])
      .filter((row) => row[0] && row[2])
      .map((row) => [0, 1, 2, 3, 4].map((index) => String(row[index] ?? "")) as ContentRow);
  } catch (error) {
    if (isMissingTab(error)) return [];
    throw error;
  }
}

/** Isi landing terbaru untuk server, misalnya harga paket saat pesanan dibuat. Alat dibaca terpisah lewat readCatalog. */
export const readSiteContent = async () => buildContent({ catalog: [], rows: await readContentRows() });

const cachedRows = unstable_cache(readContentRows, ["site-content"], { revalidate: 60, tags: [CONTENT_TAG] });

/** Terakhir yang berhasil dibaca, dipakai saat Google Sheets sedang gagal. */
let lastGoodRows: ContentRow[] = [];

export async function getPublicContentRows(): Promise<ContentRow[]> {
  try {
    lastGoodRows = await cachedRows();
  } catch (error) {
    console.error("Gagal membaca isi landing dari Google Sheets, memakai data terakhir:", error);
  }
  return lastGoodRows;
}

async function ensureTab() {
  const sheets = sheetsApi();
  const spreadsheetId = getSpreadsheetId();
  const meta = await sheets.spreadsheets.get({ spreadsheetId, fields: "sheets.properties.title" });
  if (meta.data.sheets?.some((sheet) => sheet.properties?.title === TAB)) return;
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: { requests: [{ addSheet: { properties: { title: TAB, gridProperties: { frozenRowCount: 1 } } } }] },
  });
}

/** Penyimpanan dikerjakan bergantian, supaya dua admin yang menyimpan bersamaan tidak saling menimpa. */
let queue: Promise<unknown> = Promise.resolve();

/** Mengganti isi satu bagian. Tanpa `id`, seluruh bagian diganti (dipakai tanya jawab). */
export function saveContent(section: ContentSection, entries: { id: string; values: ContentValues }[], replaceAll = false) {
  const save = async () => {
    await ensureTab();
    const spec = contentSpecs[section];
    const existing = await readContentRows();
    const ids = entries.map((entry) => entry.id);
    const kept = existing.filter(
      (row) => row[0].trim().toLowerCase() !== spec.label.toLowerCase() || (!replaceAll && !ids.includes(row[1].trim())),
    );
    const added = entries.flatMap(({ id, values }) =>
      spec.fields.map(({ key, label }): ContentRow => [spec.label, id, label, values[key]?.id ?? "", values[key]?.en ?? ""]),
    );
    const next = [HEADER, ...kept, ...added];
    // Sisa baris lama ditimpa kosong dalam permintaan yang sama, jadi isinya tidak pernah setengah tersimpan.
    const blanks = Array.from({ length: Math.max(0, existing.length + 21 - next.length) }, () => ["", "", "", "", ""]);
    await sheetsApi().spreadsheets.values.update({
      spreadsheetId: getSpreadsheetId(),
      range: `${TAB}!A1`,
      // RAW: teks admin tidak pernah dibaca sebagai rumus.
      valueInputOption: "RAW",
      requestBody: { values: [...next, ...blanks] },
    });
  };
  const result = queue.then(save);
  queue = result.catch(() => undefined);
  return result;
}
