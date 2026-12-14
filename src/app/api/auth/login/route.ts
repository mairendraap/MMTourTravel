import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import path from 'path';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  try {
    const { pin } = await request.json();

    if (!pin) {
      return NextResponse.json({ success: false, error: 'PIN tidak boleh kosong.' }, { status: 400 });
    }

    const SPREADSHEET_ID = '1fOiFNf62ujrr34y0uftMa-V69QvntSSh_lAtntUyTs4';
    const CREDENTIALS_PATH = path.join(process.cwd(), 'mmtourandtravel-dashboard-22f942009b59.json');

    const auth = new google.auth.GoogleAuth({
      keyFile: CREDENTIALS_PATH,
      scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
    });

    const sheets = google.sheets({ version: 'v4', auth });
    
    // Ambil PIN dari Credentials!A2
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: 'Credentials!A2:B2', // asumsikan PIN di A2 atau B2
    });

    const rows = res.data.values || [];
    let correctPin = '';
    
    if (rows.length > 0 && rows[0].length > 0) {
        // Coba cari di A2, jika kosong di B2
        correctPin = rows[0][0] || rows[0][1] || '';
    }

    if (!correctPin) {
      return NextResponse.json({ success: false, error: 'PIN belum dikonfigurasi di Google Sheets (Credentials!A2).' }, { status: 500 });
    }

    if (String(pin).trim() === String(correctPin).trim()) {
      const cookieStore = await cookies();
      cookieStore.set('mmtourandtravel_auth', 'authenticated_admin', {
        secure: false, 
        path: '/',
        maxAge: 60 * 60 * 24 * 30, // 30 days
      });

      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json({ success: false, error: 'PIN yang Anda masukkan salah.' }, { status: 401 });
    }

  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan sistem.' }, { status: 500 });
  }
}
