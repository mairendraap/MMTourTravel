import { settleItems } from '@/utils/order-utils';
import { isLogged, logPayment, type Payment } from '@/lib/orders/cashflow';
import { readSiteContent } from '@/lib/content/sheet-content';
import { inTurn } from '@/lib/in-turn';
import { getSpreadsheetId, sheetsApi } from '@/lib/google-sheets';

// midtrans-client tidak punya tipe TypeScript.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const midtransClient = require('midtrans-client');

export type PaymentState = 'paid' | 'pending' | 'failed';

export interface StoredOrder {
  orderId: string;
  total: number;
  /** Yang belum dibayar: total dikurangi DP (kolom P) */
  due: number;
  customerName: string;
  customerPhone: string;
  /** Kolom M: Booking, DP, Lunas, ... */
  paymentStatus: string;
  /** Kolom I: Book, Sedang Disewa, Selesai, ... */
  status: string;
  startDate: string;
  endDate: string;
  /** Kolom J, ringkasan alat: "Tenda 4P (1x), Headlamp (1x)" */
  items: string;
}

/** Yang dibutuhkan untuk membuat QR: kode, nominal, dan kontak pembeli. */
export type Chargeable = Pick<StoredOrder, 'orderId' | 'total' | 'customerName' | 'customerPhone'>;

const isFilled = (value: string | undefined) => !!value?.trim() && !value.trim().startsWith('isi_');

/** true kalau kunci Midtrans di .env.local sudah diisi (bukan "isi_..."). */
export const midtransReady = () =>
  isFilled(process.env.MIDTRANS_SERVER_KEY) && isFilled(process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY);

const coreApi = () =>
  new midtransClient.CoreApi({
    isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
    serverKey: process.env.MIDTRANS_SERVER_KEY || '',
    clientKey: process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || '',
  });

/** Rekening tujuan transfer: yang diatur admin (tab Konten), atau dari .env.local. Nomor kosong atau contoh dianggap belum diatur. */
export const bankAccount = async () => {
  const saved = (await readSiteContent()).bank;
  const { bank, number, owner } = saved.number
    ? saved
    : {
        bank: process.env.NEXT_PUBLIC_BANK_NAME?.trim() || '',
        number: process.env.NEXT_PUBLIC_BANK_ACCOUNT?.trim() || '',
        owner: process.env.NEXT_PUBLIC_BANK_OWNER?.trim() || '',
      };
  const ready = /\d/.test(number) && !/^isi/i.test(number) && !/^(\d)\1+$/.test(number.replace(/\D/g, ''));
  // Nama bank dan pemilik dari contoh tidak boleh tampil tanpa nomornya.
  return ready ? { ready, bank, number, owner } : { ready, bank: '', number: '', owner: '' };
};

const rupiah = (value: unknown) => Number(String(value ?? '').replace(/[^\d]/g, '')) || 0;

function toOrder(row: string[]): StoredOrder {
  const total = rupiah(row[7]);
  const paid = String(row[12] ?? '').toLowerCase() === 'lunas' ? total : rupiah(row[15]);
  return {
    orderId: row[0],
    total,
    due: Math.max(0, total - paid),
    customerName: row[3] || '',
    customerPhone: row[4] || '',
    status: row[8] || '',
    paymentStatus: row[12] || '',
    startDate: row[1] || '',
    endDate: row[2] || '',
    items: row[9] || '',
  };
}

/** Tidak ada lagi yang perlu dibayar: berstatus Lunas, atau DP-nya sudah menutup total. */
export const isSettled = (order: StoredOrder) => order.paymentStatus.toLowerCase() === 'lunas' || order.due === 0;

export async function readOrder(orderId: string): Promise<StoredOrder | null> {
  const res = await sheetsApi().spreadsheets.values.get({
    spreadsheetId: getSpreadsheetId(),
    range: 'Orders!A:P',
  });
  const row = (res.data.values || []).find((entry) => entry[0] === orderId);
  return row ? toOrder(row) : null;
}

/**
 * Mencatat uang yang masuk untuk satu pesanan: satu baris di Cashflow, lalu kolom M jadi "Lunas".
 * Aman dipanggil berkali-kali untuk transaksi yang sama (webhook dan cek status bisa datang bersamaan).
 */
export const markOrderPaid = (orderId: string, payment: Payment) => inTurn('orders', () => recordPayment(orderId, payment));

async function recordPayment(orderId: string, payment: Payment) {
  const sheets = sheetsApi();
  const spreadsheetId = getSpreadsheetId();

  const ordersRes = await sheets.spreadsheets.values.get({ spreadsheetId, range: 'Orders!A:V' });
  const orderRows = ordersRes.data.values || [];
  const orderIndex = orderRows.findIndex((row) => row[0] === orderId);
  if (orderIndex === -1) {
    console.error(`Pembayaran ${payment.ref ?? ''} masuk untuk pesanan yang tidak ada: ${orderId}`);
    return;
  }
  const row = orderRows[orderIndex];
  const order = toOrder(row);
  const settled = isSettled(order);
  if (settled && !payment.ref) return;

  // Total bisa berubah setelah QR dibuat (admin menambah alat). Yang kurang dicatat sebagai DP, sisanya tetap ditagih.
  const short = !settled && payment.nominal < order.due;
  const logged = await isLogged(payment);
  if (!logged) {
    await logPayment(orderId, order.customerName, settled ? 'Bayar dobel, perlu dikembalikan' : short ? 'DP' : 'Pelunasan', payment);
  }
  // Transaksi yang sudah tercatat tidak dihitung lagi sebagai pembayaran berikutnya.
  const alreadyPaid = order.total - order.due;
  if (settled || (logged && alreadyPaid > 0)) return;

  // Status pesanan tidak diubah (tetap Book sampai diambil). Hanya status bayarnya.
  const cell = (column: string, value: unknown) => ({ range: `Orders!${column}${orderIndex + 1}`, values: [[value]] });
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId,
    requestBody: {
      valueInputOption: 'USER_ENTERED',
      data: short
        ? [cell('M', 'DP'), cell('P', alreadyPaid + payment.nominal)]
        : [cell('M', 'Lunas'), cell('V', settleItems(row[21] || ''))],
    },
  });
}

/** Selama masih sandbox, QR tidak memindahkan uang sungguhan. Halaman bayar menandainya. */
const isSandbox = () => process.env.MIDTRANS_IS_PRODUCTION !== 'true';

/**
 * Kode pesanan dari ID transaksi yang dibuat website: "RNT-XXXXXX-1798289037240".
 * QR dari kasir ("...-K1798289037240") tidak cocok, karena dashboard mencatat pembayarannya sendiri dan bisa berupa DP.
 */
export const codeFromTransaction = (transactionId: unknown) =>
  /^((?:RNT|TRP)-[A-Z0-9-]+)-\d{13}$/.exec(String(transactionId ?? ''))?.[1] ?? null;

interface Qris {
  qrCodeUrl: string;
  midtransOrderId: string;
  testMode: boolean;
}

/** QR Midtrans hangus setelah 15 menit. Sebelum itu, permintaan yang sama mendapat QR yang sama. */
const REUSE_MS = 13 * 60_000;
type ActiveQris = { orderId: string; expires: number; qris: Promise<Qris> };
// Di globalThis karena Next.js bisa memuat modul yang sama lebih dari sekali untuk route berbeda.
const store = globalThis as typeof globalThis & { __mmtQris?: Map<string, ActiveQris> };
const active: Map<string, ActiveQris> = (store.__mmtQris ??= new Map());

/**
 * QRIS untuk satu order. Nominal pesanan website diambil dari sheet, bukan dari browser.
 * Selama QR sebelumnya masih berlaku dan nominalnya sama, QR itu dipakai lagi, supaya pelanggan
 * yang memuat ulang halaman tidak punya dua QR yang sama-sama bisa dibayar.
 */
export function chargeQris(order: Chargeable, { cashier = false } = {}): Promise<Qris> {
  for (const [key, entry] of active) if (entry.expires < Date.now()) active.delete(key);

  const key = `${order.orderId}|${cashier ? 'kasir' : 'web'}|${order.total}`;
  const known = active.get(key);
  if (known) return known.qris;

  // Nominalnya berubah, atau pindah dari website ke kasir: hanya satu QR per pesanan yang boleh bisa dibayar.
  void cancelQris(order.orderId);
  const qris = createQris(order, cashier);
  active.set(key, { orderId: order.orderId, expires: Date.now() + REUSE_MS, qris });
  qris.catch(() => active.delete(key));
  return qris;
}

/** Dipanggil setelah pesanan dibayar atau disimpan, supaya tagihan berikutnya mendapat QR baru. */
export function forgetQris(orderId: string) {
  for (const [key, entry] of active) if (entry.orderId === orderId) active.delete(key);
}

/** Membatalkan QR yang masih bisa dibayar, misalnya saat admin membatalkan pesanan. */
export async function cancelQris(orderId: string) {
  const pending = [...active.values()].filter((entry) => entry.orderId === orderId);
  forgetQris(orderId);
  await Promise.all(
    pending.map(({ qris }) =>
      qris
        .then(({ midtransOrderId }) => coreApi().transaction.cancel(midtransOrderId))
        // Sudah dibayar atau hangus: tidak bisa dibatalkan. Kalau dibayar, tetap tercatat lewat webhook.
        .catch(() => undefined),
    ),
  );
}

async function createQris(order: Chargeable, cashier: boolean): Promise<Qris> {
  // Order ID Midtrans harus unik per percobaan.
  const midtransOrderId = `${order.orderId}-${cashier ? 'K' : ''}${Date.now()}`;
  const response = await coreApi().charge({
    payment_type: 'qris',
    transaction_details: { gross_amount: order.total, order_id: midtransOrderId },
    customer_details: { first_name: order.customerName || 'Customer', phone: order.customerPhone || '' },
  });

  const qr = (response.actions || []).find((action: { name: string; url: string }) => action.name === 'generate-qr-code');
  if (response.status_code !== '201' || !qr?.url) {
    throw new Error(response.status_message || 'Midtrans tidak mengirim QR.');
  }
  return { qrCodeUrl: qr.url, midtransOrderId, testMode: isSandbox() };
}

/** Status transaksi dari Midtrans, sama bentuknya di notifikasi webhook dan cek status. */
export const paymentState = (result: { transaction_status?: string; fraud_status?: string }): PaymentState => {
  const status = result.transaction_status ?? '';
  if (['settlement', 'capture'].includes(status)) {
    return ['challenge', 'deny'].includes(result.fraud_status ?? '') ? 'pending' : 'paid';
  }
  return ['expire', 'cancel', 'deny', 'failure'].includes(status) ? 'failed' : 'pending';
};

/** Status satu transaksi langsung dari Midtrans. */
export async function readQris(midtransOrderId: string): Promise<{ state: PaymentState; nominal: number }> {
  try {
    const result = await coreApi().transaction.status(midtransOrderId);
    const state = paymentState(result);
    // QR yang hangus atau dibatalkan tidak boleh diberikan lagi.
    if (state === 'failed') {
      for (const [key, entry] of active) {
        if ((await entry.qris.catch(() => null))?.midtransOrderId === midtransOrderId) active.delete(key);
      }
    }
    return { state, nominal: Number(result.gross_amount) || 0 };
  } catch (error) {
    // 404: QR belum dibayar atau belum tercatat di Midtrans.
    if ((error as { httpStatusCode?: number | string }).httpStatusCode == 404) return { state: 'pending', nominal: 0 };
    throw error;
  }
}
