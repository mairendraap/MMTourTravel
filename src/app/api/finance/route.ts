import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import path from 'path';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const SPREADSHEET_ID = '1fOiFNf62ujrr34y0uftMa-V69QvntSSh_lAtntUyTs4';
    const CREDENTIALS_PATH = path.join(process.cwd(), 'mmtourandtravel-dashboard-22f942009b59.json');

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

    // Reverse the array so the most recently appended row (newest) is at the top
    transactions.reverse();

    return NextResponse.json({ success: true, data: transactions });
  } catch (error: any) {
    console.error('Error fetching finance API:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { orderId, customerName, type, paymentMethod, amount, proofUrl } = body;
    
    if (!orderId || !customerName || !type || !paymentMethod || amount === undefined) {
      return NextResponse.json({ success: false, error: 'Data tidak lengkap' }, { status: 400 });
    }

    const SPREADSHEET_ID = '1fOiFNf62ujrr34y0uftMa-V69QvntSSh_lAtntUyTs4';
    const CREDENTIALS_PATH = path.join(process.cwd(), 'mmtourandtravel-dashboard-22f942009b59.json');

    const auth = new google.auth.GoogleAuth({
      keyFile: CREDENTIALS_PATH,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    const sheets = google.sheets({ version: 'v4', auth });
    
    const now = new Date();
    const date = now.toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: '2-digit' });
    const time = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: 'Cashflow!A:H',
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[date, time, orderId, customerName, type, paymentMethod, amount, proofUrl || '']],
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error saving finance API:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

