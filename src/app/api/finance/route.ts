import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import path from 'path';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const SPREADSHEET_ID = '1fOiFNf62ujrr34y0uftMa-V69QvntSSh_lAtntUyTs4';
    const CREDENTIALS_PATH = path.join(process.cwd(), 'skyrent-dashboard-22f942009b59.json');

    const auth = new google.auth.GoogleAuth({
      keyFile: CREDENTIALS_PATH,
      scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
    });

    const sheets = google.sheets({ version: 'v4', auth });
    
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: 'Cashflow!A:H',
    });

    const rows = res.data.values || [];
    const data = rows.length > 0 && rows[0][0] === 'Tanggal' ? rows.slice(1) : rows;

    const transactions = [];
    for (const row of data) {
      if (!row || row.length === 0 || !row[0]) continue;
      
      transactions.push({
        date: row[0],
        time: row[1],
        orderId: row[2],
        customerName: row[3],
        type: row[4], // DP, Pelunasan, Lunas Awal
        paymentMethod: row[5], // Cash, Transfer, QRIS
        amount: Number(row[6]) || 0,
        proofUrl: row[7] || null
      });
    }

    // Sort descending by date & time
    transactions.sort((a, b) => {
      const dtA = new Date(`${a.date}T${a.time}`).getTime();
      const dtB = new Date(`${b.date}T${b.time}`).getTime();
      return dtB - dtA;
    });

    return NextResponse.json({ success: true, data: transactions });
  } catch (error: any) {
    console.error('Error fetching finance API:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
