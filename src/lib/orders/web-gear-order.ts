import { revalidateTag } from 'next/cache';
import { POST as createDashboardOrder } from '@/app/api/order/route';
import { CATALOG_TAG, readCatalog } from '@/lib/catalog/sheet-catalog';
import { gearBundles } from '@/content/gear';
import { LIMITS } from '@/lib/booking';
import { fromIsoDate, toIsoDate } from '@/lib/date';

/** Isi pesanan sewa alat dari landing. Harga tidak dikirim browser, semuanya dihitung ulang di sini. */
export interface WebGearOrderInput {
  /** ID alat (dari katalog) atau ID paket bundel, berisi jumlahnya */
  cart: Record<string, number>;
  /** Tanggal mulai sewa, YYYY-MM-DD */
  date: string;
  days: number;
  contact: { name: string; phone: string; email?: string; notes?: string };
}

export interface WebGearOrder {
  orderId: string;
  total: number;
}

/** Kesalahan yang aman ditampilkan ke pengunjung. */
export class OrderInputError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

/** Item seperti yang dibaca dashboard dari kolom Items JSON di tab Orders. */
interface DashboardItem {
  id: string;
  catalogId: string;
  name: string;
  qty: number;
  pricePerDay: number;
  isCustom?: boolean;
}

/** Format ID yang sama dengan dashboard. Pemindai QR di dashboard mencari awalan "RNT-". */
const newOrderId = () => {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const unique = Math.floor(Date.now() / 1000).toString().slice(-4);
  const rand = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `RNT-${unique}${rand}-${yy}${mm}`;
};

const todayInJakarta = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());

const addDays = (iso: string, days: number) => {
  const date = fromIsoDate(iso);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
};

function validate(input: WebGearOrderInput) {
  const { cart, date, days, contact } = input ?? {};

  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date <= todayInJakarta()) {
    throw new OrderInputError('Tanggal sewa paling cepat besok.');
  }
  if (!Number.isInteger(days) || days < LIMITS.days.min || days > LIMITS.days.max) {
    throw new OrderInputError(`Lama sewa ${LIMITS.days.min} sampai ${LIMITS.days.max} hari.`);
  }
  if (!contact?.name?.trim() || String(contact.phone ?? '').replace(/\D/g, '').length < 9) {
    throw new OrderInputError('Nama dan nomor WhatsApp wajib diisi.');
  }

  const entries = Object.entries(cart ?? {});
  if (entries.length === 0) throw new OrderInputError('Pilih minimal satu alat.');
  for (const [, quantity] of entries) {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      throw new OrderInputError('Jumlah alat tidak valid.');
    }
  }
  return entries;
}

/**
 * Membuat pesanan sewa alat dari landing dan mencatatnya lewat logika pesanan dashboard,
 * jadi pesanan muncul di dashboard seperti pesanan kasir: status Book, jadwal, dan status katalog ikut diperbarui.
 */
export async function createWebGearOrder(input: WebGearOrderInput): Promise<WebGearOrder> {
  const entries = validate(input);
  const products = await readCatalog();
  const items: DashboardItem[] = [];

  for (const [id, quantity] of entries) {
    const bundle = gearBundles.find((entry) => entry.id === id);
    if (bundle) {
      if (quantity > bundle.stock) throw new OrderInputError(`Stok ${bundle.name.id} tidak cukup.`, 409);
      // Paket bundel belum ada di tab Catalog, jadi dicatat sebagai item khusus.
      items.push({ id: bundle.id, catalogId: bundle.id, name: bundle.name.id, qty: quantity, pricePerDay: bundle.pricePerDay, isCustom: true });
      continue;
    }

    const product = products.find((entry) => entry.id === id);
    if (!product) throw new OrderInputError('Ada alat yang sudah tidak tersedia. Muat ulang halaman.', 409);
    if (quantity > product.stock) {
      throw new OrderInputError(`Stok ${product.name} tinggal ${product.stock}. Ubah jumlahnya lalu coba lagi.`, 409);
    }

    // Ambil unit yang masih Tersedia. Satu baris katalog = satu item, supaya dashboard bisa menandai tiap unit.
    let needed = quantity;
    for (const unit of product.units) {
      if (needed === 0) break;
      const take = Math.min(needed, unit.available);
      if (take === 0) continue;
      items.push({ id: unit.catalogId, catalogId: unit.catalogId, name: product.name, qty: take, pricePerDay: product.pricePerDay });
      needed -= take;
    }
  }

  const { date, days, contact } = input;
  const total = items.reduce((sum, item) => sum + item.pricePerDay * item.qty, 0) * days;
  const orderId = newOrderId();
  const notes = [
    'Pesanan dari website.',
    contact.email?.trim() && `Email: ${contact.email.trim()}.`,
    contact.notes?.trim() && `Catatan: ${contact.notes.trim()}`,
  ]
    .filter(Boolean)
    .join(' ');

  // Dashboard menghitung lama sewa termasuk hari pertama dan terakhir, jadi tanggal kembali = mulai + (hari - 1).
  const response = await createDashboardOrder(
    new Request('http://localhost/api/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId,
        customerInfo: {
          name: contact.name.trim(),
          phone: String(contact.phone).trim(),
          gender: '-',
          address: '-',
          dpNominal: 0,
          paymentMethod: 'Website',
        },
        items,
        startDate: date,
        endDate: addDays(date, days - 1),
        paymentStatus: 'Booking',
        grandTotal: total,
        notes,
      }),
    }),
  );

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.error || 'Gagal mencatat pesanan.');
  }

  revalidateTag(CATALOG_TAG, { expire: 0 });
  return { orderId, total };
}
