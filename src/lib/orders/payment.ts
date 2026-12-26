import { settleItems } from '@/utils/order-utils';
import { jakartaStamp } from '@/lib/jakarta-time';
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
  return { ready, bank, number: ready ? number : '', owner };
};

export async function readOrder(orderId: string): Promise<StoredOrder | null> {
  const res = await sheetsApi().spreadsheets.values.get({
    spreadsheetId: getSpreadsheetId(),
    range: 'Orders!A:P',
  });
  const row = (res.data.values || []).find((entry) => entry[0] === orderId);
  if (!row) return null;
  const rupiah = (value: unknown) => Number(String(value ?? '').replace(/[^\d]/g, '')) || 0;
  const total = rupiah(row[7]);
  const paid = String(row[12] ?? '').toLowerCase() === 'lunas' ? total : rupiah(row[15]);
  return {
    orderId,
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

/**
 * Mencatat pembayaran lunas: kolom M jadi "Lunas" dan satu baris di Cashflow.
 * Aman dipanggil berkali-kali (webhook dan cek status bisa datang bersamaan): order yang sudah lunas dilewati.
 */
export const markOrderPaid = (orderId: string, nominalPaid: number, method = 'QRIS Midtrans') =>
  inTurn('orders', () => recordPayment(orderId, nominalPaid, method));

async function recordPayment(orderId: string, nominalPaid: number, method: string) {
  const sheets = sheetsApi();
  const spreadsheetId = getSpreadsheetId();

  const ordersRes = await sheets.spreadsheets.values.get({ spreadsheetId, range: 'Orders!A:V' });
  const orderRows = ordersRes.data.values || [];
  const orderIndex = orderRows.findIndex((row) => row[0] === orderId);
  if (orderIndex === -1) return false;
  if (String(orderRows[orderIndex][12] || '').toLowerCase() === 'lunas') return true;

  const customerName = orderRows[orderIndex][3];

  // Status pesanan tidak diubah (tetap Book sampai diambil). Hanya status bayar yang jadi Lunas.
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId,
    requestBody: {
      valueInputOption: 'USER_ENTERED',
      data: [
        { range: `Orders!M${orderIndex + 1}`, values: [['Lunas']] },
        { range: `Orders!V${orderIndex + 1}`, values: [[settleItems(orderRows[orderIndex][21] || '')]] },
      ],
    },
  });

  const qris = method === 'QRIS Midtrans';
  const { date: dateStr, time: timeStr } = jakartaStamp();

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: 'Cashflow!A:A',
    valueInputOption: 'USER_ENTERED',
    insertDataOption: 'INSERT_ROWS',
    requestBody: {
      values: [
        [
          dateStr,
          timeStr,
          orderId,
          customerName || 'Customer',
          qris ? 'Pelunasan / QRIS' : 'Pelunasan',
          method,
          nominalPaid,
          qris ? 'Midtrans Auto-Verified' : 'Dikonfirmasi admin',
        ],
      ],
    },
  });
  return true;
}

/** Membuat QR pembayaran untuk satu order. Nominal diambil dari sheet, bukan dari browser. */
export async function chargeQris(order: Chargeable) {
  // Order ID Midtrans harus unik per percobaan; ID asli disimpan di custom_field1 untuk webhook.
  const midtransOrderId = `${order.orderId}-${Date.now()}`;
  const response = await coreApi().charge({
    payment_type: 'gopay',
    transaction_details: { gross_amount: order.total, order_id: midtransOrderId },
    customer_details: { first_name: order.customerName || 'Customer', phone: order.customerPhone || '' },
    custom_field1: order.orderId,
  });

  const qr = (response.actions || []).find((action: { name: string; url: string }) => action.name === 'generate-qr-code');
  if (response.status_code !== '201' || !qr?.url) {
    throw new Error(response.status_message || 'Midtrans tidak mengirim QR.');
  }
  return { qrCodeUrl: qr.url as string, midtransOrderId };
}

/**
 * Membaca status transaksi di Midtrans dan mencatatnya kalau sudah lunas.
 * `markPaid` menentukan ke mana dicatat: Orders untuk sewa alat (bawaan), Bookings untuk paket wisata.
 */
export async function syncQrisPayment(
  order: Chargeable,
  midtransOrderId: string,
  markPaid: (orderId: string, nominal: number) => Promise<unknown> = markOrderPaid,
): Promise<PaymentState> {
  let result;
  try {
    result = await coreApi().transaction.status(midtransOrderId);
  } catch (error) {
    // 404: QR belum dibayar atau belum tercatat di Midtrans.
    if ((error as { httpStatusCode?: number | string }).httpStatusCode == 404) return 'pending';
    throw error;
  }

  const paid =
    (result.transaction_status === 'settlement' || result.transaction_status === 'capture') &&
    result.fraud_status !== 'challenge' &&
    result.fraud_status !== 'deny';
  if (paid) {
    await markPaid(order.orderId, Number(result.gross_amount) || order.total);
    return 'paid';
  }
  if (['expire', 'cancel', 'deny', 'failure'].includes(result.transaction_status)) return 'failed';
  return 'pending';
}
