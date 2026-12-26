import { bankAccount, chargeQris, markOrderPaid, midtransReady, readOrder, syncQrisPayment, type Chargeable } from '@/lib/orders/payment';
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
  markPaid: (code: string, nominal: number) => Promise<unknown>;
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
      markPaid: (id, nominal) => markBookingPaid(id, nominal, 'QRIS Midtrans'),
    };
  }

  if (code.startsWith('RNT-')) {
    const order = await readOrder(code);
    if (!order) throw new LookupError(NOT_FOUND, 404);
    const paid = order.paymentStatus.toLowerCase() === 'lunas';
    const status: PublicStatus = /selesai/i.test(order.status)
      ? 'done'
      : /batal/i.test(order.status)
        ? 'cancelled'
        : paid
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
      markPaid: markOrderPaid,
    };
  }

  throw new LookupError(NOT_FOUND, 404);
}

/**
 * Data pesanan untuk pengunjung. Kalau `ref` (ID transaksi QRIS) dikirim dan belum lunas,
 * status di Midtrans ikut dicek supaya pembayaran langsung tercatat walau webhook belum sampai.
 */
export async function lookupBooking(code: string, ref = ''): Promise<PublicBooking> {
  const found = await find(code);
  // ref harus milik pesanan ini, supaya tidak bisa memakai pembayaran pesanan lain.
  if (found.view.canPay && ref.startsWith(`${code}-`) && midtransReady()) {
    const state = await syncQrisPayment(found.charge, ref, found.markPaid);
    if (state === 'paid') return { ...found.view, status: 'paid', canPay: false };
  }
  return found.view;
}

/** Menyiapkan QRIS atau rekening transfer. Nominal selalu dari sheet. */
export async function preparePaymentFor(code: string, method: 'qris' | 'transfer') {
  const { view, charge } = await find(code);
  if (view.status === 'paid') return { method, total: view.total, paid: true };
  if (!view.canPay) throw new LookupError('Pesanan ini belum bisa dibayar.', 409);
  if (method === 'transfer') return { method, total: view.total, bank: await bankAccount() };
  if (!midtransReady()) return { method, total: view.total, unavailable: true };
  return { method, total: view.total, ...(await chargeQris(charge)) };
}

/** Dipakai webhook Midtrans: kode TRP- dicatat di Bookings, selain itu di Orders. */
export const markPaidByCode = (code: string, nominal: number) =>
  isTourCode(code) ? markBookingPaid(code, nominal, 'QRIS Midtrans') : markOrderPaid(code, nominal);
