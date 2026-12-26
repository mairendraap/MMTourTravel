import { jakartaStamp } from '@/lib/jakarta-time';
import { revalidateTag } from 'next/cache';
import { CATALOG_TAG, readCatalog } from '@/lib/catalog/sheet-catalog';
import { LIMITS } from '@/lib/booking';
import { newBookingCode } from '@/lib/booking-code';
import { readSiteContent } from '@/lib/content/sheet-content';
import { cleanPhone, cleanText } from '@/lib/clean-text';
import { fromIsoDate, toIsoDate } from '@/lib/date';
import { inTurn } from '@/lib/in-turn';
import { createDashboardOrder } from '@/lib/orders/dashboard-order';
import { readOrder } from '@/lib/orders/payment';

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

/**
 * Awalan "RNT-" dicari pemindai QR di dashboard. Kode yang sudah dipakai harus dihindari:
 * /api/order menganggap ID yang sudah ada sebagai perubahan pesanan lama.
 */
const newOrderId = async () => {
  let code = newBookingCode('RNT');
  while (await readOrder(code)) code = newBookingCode('RNT');
  return code;
};

const todayInJakarta = () =>
  jakartaStamp().date;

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
  if (!cleanText(contact?.name, 80) || cleanPhone(contact?.phone).length < 9) {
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
  // Baca stok dan catat pesanan dalam satu giliran, supaya satu unit tidak dipesan dua orang.
  return inTurn('orders', () => placeOrder(input, entries));
}

async function placeOrder(input: WebGearOrderInput, entries: [string, number][]): Promise<WebGearOrder> {
  const [products, { bundles }] = await Promise.all([readCatalog(), readSiteContent()]);
  const items: DashboardItem[] = [];

  for (const [id, quantity] of entries) {
    const bundle = bundles.find((entry) => entry.id === id);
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

  const { date, days } = input;
  const contact = {
    name: cleanText(input.contact.name, 80),
    phone: cleanPhone(input.contact.phone),
    email: cleanText(input.contact.email, 120),
    notes: cleanText(input.contact.notes, 500),
  };
  const total = items.reduce((sum, item) => sum + item.pricePerDay * item.qty, 0) * days;
  const orderId = await newOrderId();
  const notes = [
    'Pesanan dari website.',
    contact.email && `Email: ${contact.email}.`,
    contact.notes && `Catatan: ${contact.notes}`,
  ]
    .filter(Boolean)
    .join(' ');

  // Dashboard menghitung lama sewa per 24 jam, jadi tanggal kembali = mulai + jumlah hari.
  const response = await createDashboardOrder(
    new Request('http://localhost/api/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId,
        customerInfo: {
          name: contact.name,
          phone: contact.phone,
          gender: '-',
          address: '-',
          dpNominal: 0,
          paymentMethod: 'Website',
        },
        items,
        startDate: date,
        endDate: addDays(date, days),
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
