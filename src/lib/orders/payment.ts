import { getSpreadsheetId, sheetsApi } from '@/lib/google-sheets';

// midtrans-client tidak punya tipe TypeScript.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const midtransClient = require('midtrans-client');

export type PaymentState = 'paid' | 'pending' | 'failed';

export interface StoredOrder {
  orderId: string;
  total: number;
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

/** Rekening tujuan transfer, dari .env.local. Nomor berisi "isi..." atau kosong dianggap belum diatur. */
export const bankAccount = () => {
  const number = process.env.NEXT_PUBLIC_BANK_ACCOUNT?.trim() ?? '';
  const ready = /\d/.test(number) && !/^isi/i.test(number) && !/^(\d)\1+$/.test(number.replace(/\D/g, ''));
  return {
    ready,
    bank: process.env.NEXT_PUBLIC_BANK_NAME?.trim() || '',
    number: ready ? number : '',
    owner: process.env.NEXT_PUBLIC_BANK_OWNER?.trim() || '',
  };
};

export async function readOrder(orderId: string): Promise<StoredOrder | null> {
  const res = await sheetsApi().spreadsheets.values.get({
    spreadsheetId: getSpreadsheetId(),
    range: 'Orders!A:M',
  });
  const row = (res.data.values || []).find((entry) => entry[0] === orderId);
  if (!row) return null;
  return {
    orderId,
    total: Number(String(row[7] ?? '').replace(/[^\d]/g, '')) || 0,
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
export async function markOrderPaid(orderId: string, nominalPaid: number, method = 'QRIS Midtrans') {
  const sheets = sheetsApi();
  const spreadsheetId = getSpreadsheetId();

  const ordersRes = await sheets.spreadsheets.values.get({ spreadsheetId, range: 'Orders!A:M' });
  const orderRows = ordersRes.data.values || [];
  const orderIndex = orderRows.findIndex((row) => row[0] === orderId);
  if (orderIndex === -1) return false;
  if (String(orderRows[orderIndex][12] || '').toLowerCase() === 'lunas') return true;

  const customerName = orderRows[orderIndex][3];

  // Status pesanan tidak diubah (tetap Book sampai diambil). Hanya status bayar yang jadi Lunas.
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `Orders!M${orderIndex + 1}`,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [['Lunas']] },
  });

  const qris = method === 'QRIS Midtrans';
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }));
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toTimeString().split(' ')[0];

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
