import { getSpreadsheetId, sheetsApi } from '@/lib/google-sheets';
import { jakartaStamp } from '@/lib/jakarta-time';

/** Satu pembayaran yang masuk. `ref` diisi untuk QRIS: ID transaksi Midtrans. */
export interface Payment {
  nominal: number;
  method: 'QRIS Midtrans' | 'Transfer Bank';
  ref?: string;
}

const noteFor = ({ ref }: Payment) => (ref ? `Midtrans ${ref}` : 'Dikonfirmasi admin');

/** true kalau transaksi QRIS ini sudah ada di Cashflow. Midtrans bisa mengirim notifikasi yang sama berkali-kali. */
export async function isLogged(payment: Payment) {
  if (!payment.ref) return false;
  const res = await sheetsApi().spreadsheets.values.get({ spreadsheetId: getSpreadsheetId(), range: 'Cashflow!H:H' });
  return (res.data.values || []).some(([note]) => note === noteFor(payment));
}

export async function logPayment(code: string, name: string, type: string, payment: Payment) {
  const { date, time } = jakartaStamp();
  await sheetsApi().spreadsheets.values.append({
    spreadsheetId: getSpreadsheetId(),
    range: 'Cashflow!A:A',
    valueInputOption: 'USER_ENTERED',
    insertDataOption: 'INSERT_ROWS',
    requestBody: {
      values: [[date, time, code, name || 'Customer', type, payment.method, payment.nominal, noteFor(payment)]],
    },
  });
}
