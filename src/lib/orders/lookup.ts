import type { Payment } from '@/lib/orders/cashflow';
import { bankAccount, chargeQris, forgetQris, isSettled, markOrderPaid, midtransReady, readOrder, type Chargeable } from '@/lib/orders/payment';
import { calculateDays } from '@/utils/order-utils';
import { findBooking, isTourCode, markBookingPaid } from '@/lib/tours/bookings';

/**
 * Cek pesanan di landing: pengunjung cukup mengetik kode booking.
 * Paket wisata (TRP-...) dibaca dari tab Bookings, sewa alat (RNT-...) dari tab Orders.
 */
export type PublicStatus = 'waiting' | 'unpaid' | 'paid' | 'rejected' | 'cancelled' | 'done';

export interface PublicBooking {
  code: string;
  kind: 'tour' | 'gear';
  status: PublicStatus;
  /** Nama paket, kosong untuk sewa alat */
  packageName: string;
  packageId: string;
  date: string;
  endDate: string;
  /** Jumlah peserta (paket wisata) */
  pax: number;
  /** Lama sewa (sewa alat) */
  days: number;
  name: string;
  gear: string;
  total: number;
  /** Alasan ditolak atau catatan admin */
  remark: string;
  canPay: boolean;
}

export class LookupError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

const NOT_FOUND = 'Pesanan tidak ditemukan. Periksa lagi kode bookingnya.';

export const normalizeCode = (value: unknown) =>
  String(value ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');

/** Kode dari kasir (RNT-1234567-2612) berupa angka dan bisa ditebak, jadi nama di tiketnya disamarkan: "Budi S***". */
const maskName = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((word, index) => (index === 0 ? word : `${word[0]}***`))
    .join(' ');
const isGuessable = (code: string) => /^RNT-[\d-]+$/.test(code);

interface Found {
  view: PublicBooking;
  charge: Chargeable;
}

async function find(code: string): Promise<Found> {
  if (isTourCode(code)) {
    const booking = await findBooking(code);
    if (!booking) throw new LookupError(NOT_FOUND, 404);
    return {
      view: {
        code,
        kind: 'tour',
        status: booking.status,
        packageName: booking.packageName,
        packageId: booking.packageId,
        date: booking.date,
        endDate: '',
        pax: booking.pax,
        days: 0,
        name: booking.name,
        gear: booking.gear,
        total: booking.total,
        remark: booking.remark,
        canPay: booking.status === 'unpaid',
      },
      charge: { orderId: code, total: booking.total, customerName: booking.name, customerPhone: booking.phone },
    };
  }

  if (code.startsWith('RNT-')) {
    const order = await readOrder(code);
    if (!order) throw new LookupError(NOT_FOUND, 404);
    const status: PublicStatus = /selesai/i.test(order.status)
      ? 'done'
      : /batal/i.test(order.status)
        ? 'cancelled'
        : isSettled(order)
          ? 'paid'
          : 'unpaid';
    return {
      view: {
        code,
        kind: 'gear',
        status,
        packageName: '',
        packageId: '',
        date: order.startDate.slice(0, 10),
        endDate: order.endDate.slice(0, 10),
        pax: 0,
        days: calculateDays(order.startDate, order.endDate),
        name: isGuessable(code) ? maskName(order.customerName) : order.customerName,
        gear: order.items,
        total: status === 'unpaid' ? order.due : order.total,
        remark: status === 'unpaid' && order.due < order.total ? `DP Rp ${(order.total - order.due).toLocaleString('id-ID')} sudah kami terima. Tinggal bayar sisanya.` : '',
        canPay: status === 'unpaid',
      },
      charge: { ...order, total: order.due },
    };
  }

  throw new LookupError(NOT_FOUND, 404);
}

/** Data pesanan untuk pengunjung. */
export const lookupBooking = async (code: string): Promise<PublicBooking> => (await find(code)).view;

/** Menyiapkan QRIS atau rekening transfer. Nominal selalu dari sheet. */
export async function preparePaymentFor(code: string, method: 'qris' | 'transfer') {
  const { view, charge } = await find(code);
  if (view.status === 'paid') return { method, total: view.total, paid: true };
  if (!view.canPay) throw new LookupError('Pesanan ini belum bisa dibayar.', 409);
  if (method === 'transfer') return { method, total: view.total, bank: await bankAccount() };
  if (!midtransReady()) return { method, total: view.total, unavailable: true };
  return { method, total: view.total, ...(await chargeQris(charge)) };
}

/** Mencatat pembayaran QRIS: kode TRP- di Bookings, selain itu di Orders. `ref` adalah ID transaksi Midtrans. */
export async function recordQris(code: string, nominal: number, ref: string) {
  const payment: Payment = { nominal, method: 'QRIS Midtrans', ref };
  await (isTourCode(code) ? markBookingPaid(code, payment) : markOrderPaid(code, payment));
  forgetQris(code);
}
