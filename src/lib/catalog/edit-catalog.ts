import { randomInt } from "crypto";
import { cleanText } from "@/lib/clean-text";
import { isMediaUrl } from "@/lib/content/fields";
import { ContentInputError } from "@/lib/content/validate";
import { getSpreadsheetId, sheetsApi } from "@/lib/google-sheets";
import { gearKey, isRented, readCatalog, readCatalogRows, type CatalogProduct } from "./sheet-catalog";

/** Status yang boleh dipilih admin. Disewa dan Book hanya diatur oleh pesanan. */
export const EDITABLE_STATUS = ["Tersedia", "Maintenance"] as const;

const MAX_UNITS = 50;

interface GearFields {
  name: string;
  category: string;
  pricePerDay: number;
  photo: string;
}

/** Isi alat untuk formulir edit di landing. */
export const listGearForEdit = async () =>
  (await readCatalog()).map(({ id, name, category, pricePerDay, photo, units }) => ({
    id,
    name,
    category,
    pricePerDay,
    photo: photo ?? "",
    units: units.map(({ catalogId, status }) => ({ catalogId, status, rented: isRented(status) })),
  }));

export type EditableGear = Awaited<ReturnType<typeof listGearForEdit>>[number];

function cleanFields(input: Record<string, unknown>): GearFields {
  const name = cleanText(input.name, 40);
  const pricePerDay = Number(input.pricePerDay);
  const photo = String(input.photo ?? "");
  if (!name) throw new ContentInputError("Nama alat wajib diisi.");
  if (!Number.isInteger(pricePerDay) || pricePerDay < 1000 || pricePerDay > 100_000_000) {
    throw new ContentInputError("Harga per hari minimal Rp 1.000.");
  }
  if (photo && !isMediaUrl(photo)) throw new ContentInputError("Foto tidak valid. Unggah ulang fotonya.");
  return { name, category: cleanText(input.category, 40) || "Alat hiking", pricePerDay, photo };
}

const cleanCount = (value: unknown, min: number) => {
  const count = Number(value);
  if (!Number.isInteger(count) || count < min || count > MAX_UNITS) throw new ContentInputError(`Jumlah unit ${min} sampai ${MAX_UNITS}.`);
  return count;
};

const rowValues = (id: string, fields: GearFields, status: string) => [
  id,
  fields.category,
  fields.name,
  fields.pricePerDay,
  status,
  fields.photo,
];

async function appendUnits(fields: GearFields, count: number) {
  if (count === 0) return;
  const used = new Set((await readCatalogRows()).map((row) => row[0]));
  const rows = Array.from({ length: count }, () => {
    let id = "";
    do id = `CAT-${randomInt(100_000).toString().padStart(5, "0")}`;
    while (used.has(id));
    used.add(id);
    return rowValues(id, fields, "Tersedia");
  });
  await sheetsApi().spreadsheets.values.append({
    spreadsheetId: getSpreadsheetId(),
    range: "Catalog!A:F",
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: rows },
  });
}

async function deleteRows(rows: number[]) {
  if (rows.length === 0) return;
  const sheets = sheetsApi();
  const spreadsheetId = getSpreadsheetId();
  const meta = await sheets.spreadsheets.get({ spreadsheetId, fields: "sheets.properties(sheetId,title)" });
  const sheetId = meta.data.sheets?.find((sheet) => sheet.properties?.title === "Catalog")?.properties?.sheetId;
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      // Dari bawah ke atas, supaya nomor baris yang belum dihapus tidak bergeser.
      requests: rows
        .toSorted((a, b) => b - a)
        .map((row) => ({ deleteDimension: { range: { sheetId, dimension: "ROWS", startIndex: row - 1, endIndex: row } } })),
    },
  });
}

const findProduct = (products: CatalogProduct[], id: unknown) => {
  const product = products.find((entry) => entry.id === id);
  if (!product) throw new ContentInputError("Alat ini sudah berubah atau dihapus. Muat ulang halaman.");
  return product;
};

/** Alat dengan nama sama digabung jadi satu kartu, jadi nama harus berbeda. */
const assertFreeName = (products: CatalogProduct[], name: string, except?: CatalogProduct) => {
  if (products.some((entry) => entry !== except && gearKey(entry.name) === gearKey(name))) {
    throw new ContentInputError("Sudah ada alat dengan nama itu.");
  }
};

/** Perubahan katalog dikerjakan bergantian, karena nomor baris bisa bergeser saat ada unit yang dihapus. */
let queue: Promise<unknown> = Promise.resolve();
const inTurn = <T>(task: () => Promise<T>) => {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
};

export const createGear = (input: Record<string, unknown>) =>
  inTurn(async () => {
    const fields = cleanFields(input);
    const count = cleanCount(input.add, 1);
    assertFreeName(await readCatalog(), fields.name);
    await appendUnits(fields, count);
  });

export const updateGear = (input: Record<string, unknown>) =>
  inTurn(async () => {
    const fields = cleanFields(input);
    const add = cleanCount(input.add ?? 0, 0);
    const products = await readCatalog();
    const product = findProduct(products, input.id);
    assertFreeName(products, fields.name, product);

    const remove = new Set(Array.isArray(input.remove) ? input.remove.map(String) : []);
    const statuses = (input.statuses && typeof input.statuses === "object" ? input.statuses : {}) as Record<string, unknown>;
    const removed = product.units.filter((unit) => remove.has(unit.catalogId));
    if (removed.some((unit) => isRented(unit.status))) throw new ContentInputError("Unit yang sedang disewa atau dipesan tidak bisa dihapus.");
    if (product.units.length - removed.length + add < 1) throw new ContentInputError("Sisakan minimal satu unit, atau hapus alatnya.");

    const data = product.units
      .filter((unit) => !removed.includes(unit))
      .flatMap((unit) => {
        const status = EDITABLE_STATUS.find((option) => option === statuses[unit.catalogId]);
        return [
          { range: `Catalog!B${unit.row}:D${unit.row}`, values: [[fields.category, fields.name, fields.pricePerDay]] },
          { range: `Catalog!F${unit.row}`, values: [[fields.photo]] },
          // Status hanya ditulis kalau memang diganti, supaya pesanan yang baru masuk tidak tertimpa.
          ...(status && status !== unit.status && !isRented(unit.status) ? [{ range: `Catalog!E${unit.row}`, values: [[status]] }] : []),
        ];
      });
    if (data.length > 0) {
      await sheetsApi().spreadsheets.values.batchUpdate({
        spreadsheetId: getSpreadsheetId(),
        requestBody: { valueInputOption: "RAW", data },
      });
    }
    await deleteRows(removed.map((unit) => unit.row));
    await appendUnits(fields, add);
  });

export const deleteGear = (id: unknown) =>
  inTurn(async () => {
    const product = findProduct(await readCatalog(), id);
    if (product.units.some((unit) => isRented(unit.status))) {
      throw new ContentInputError("Alat ini sedang disewa atau dipesan, jadi belum bisa dihapus.");
    }
    await deleteRows(product.units.map((unit) => unit.row));
  });
