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
      range: 'Vouchers!A:E',
    });

    const rows = res.data.values || [];
    const vouchersData = rows.length > 0 && rows[0][0] === 'Kode_Voucher' ? rows.slice(1) : rows;

    const result = [];
    for (const row of vouchersData) {
      if (!row || row.length === 0 || !row[0]) continue;
      
      const code = row[0];
      const type = row[1]; // Nominal / Persen
      const value = parseInt(row[2]) || 0;
      const status = row[3] ? row[3].toString().trim().toLowerCase() : ''; // Aktif / Active
      const notes = row[4] || '';

      if (status === 'aktif' || status === 'active') {
        result.push({
          code: code.toUpperCase(),
          type,
          value,
          notes
        });
      }
    }

    return NextResponse.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Error fetching vouchers API:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
