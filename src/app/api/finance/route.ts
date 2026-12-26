import { jakartaStamp } from '@/lib/jakarta-time';
import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import { google } from 'googleapis';
import { getSpreadsheetId, googleCredentials } from '@/lib/google-sheets';
import { sheetLink } from '@/lib/uploads';

export const dynamic = 'force-dynamic';

/** Google Sheets menyimpan tanggal sebagai jumlah hari sejak 30 Desember 1899, dan jam sebagai pecahan hari. */
const fromSerial = (value: unknown) => (typeof value === 'number' ? new Date(Math.round(value * 86_400) * 1000 + Date.UTC(1899, 11, 30)).toISOString() : null);
const sheetDate = (value: unknown) => fromSerial(value)?.slice(0, 10) ?? String(value ?? '');
const sheetTime = (value: unknown) => fromSerial(value)?.slice(11, 19) ?? String(value ?? '');

export async function GET() {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const SPREADSHEET_ID = getSpreadsheetId();

    const auth = new google.auth.GoogleAuth({
      ...googleCredentials(),
      scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
    });

    const sheets = google.sheets({ version: 'v4', auth });
    
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: 'Cashflow!A:H',
      // Nilai asli, supaya tanggal tidak bergantung pada format sel di sheet.
      valueRenderOption: 'UNFORMATTED_VALUE',
    });

    const rows = res.data.values || [];
    const data = rows.length > 0 && rows[0][0] === 'Tanggal' ? rows.slice(1) : rows;

    const transactions = [];
    for (const row of data) {
      if (!row || row.length === 0 || !row[0]) continue;
      
      transactions.push({
        date: sheetDate(row[0]),
        time: sheetTime(row[1]),
        orderId: String(row[2] ?? ''),
        customerName: String(row[3] ?? ''),
        type: row[4], // DP, Pelunasan, Lunas Awal
        paymentMethod: row[5], // Cash, Transfer, QRIS
        amount: Number(row[6]) || 0,
        // Kolom ini juga berisi keterangan seperti "Dikonfirmasi admin", yang bukan tautan.
        proofUrl: /^(\/|https?:)/.test(String(row[7] ?? '')) ? row[7] : null
      });
    }

    // Reverse the array so the most recently appended row (newest) is at the top
    transactions.reverse();

    return NextResponse.json({ success: true, data: transactions });
  } catch (error: any) {
    console.error('Error fetching finance API:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const body = await req.json();
    const { orderId, customerName, type, paymentMethod, amount, proofUrl } = body;
    
    if (!orderId || !customerName || !type || !paymentMethod || amount === undefined) {
      return NextResponse.json({ success: false, error: 'Data tidak lengkap' }, { status: 400 });
    }

    const SPREADSHEET_ID = getSpreadsheetId();

    const auth = new google.auth.GoogleAuth({
      ...googleCredentials(),
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    const sheets = google.sheets({ version: 'v4', auth });
    
    const { date, time } = jakartaStamp();
    
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: 'Cashflow!A:H',
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[date, time, orderId, customerName, type, paymentMethod, amount, sheetLink(proofUrl)]],
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error saving finance API:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

