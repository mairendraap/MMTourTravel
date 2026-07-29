import { NextResponse } from 'next/server';
import path from 'path';
import { writeFile, mkdir } from 'fs/promises';
import { google } from 'googleapis';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    let phone = formData.get('phone') as string;
    const message = formData.get('message') as string;
    const file = formData.get('file') as File | null;
    const filename = formData.get('filename') as string;
    const orderId = formData.get('orderId') as string;

    if ((!phone && !orderId) || !message || !file || !filename) {
      console.error('Missing WA data:', { phone: !!phone, orderId: !!orderId, message: !!message, file: !!file, filename: !!filename });
      return NextResponse.json({ success: false, error: 'Data tidak lengkap (phone/orderId, message, file, filename dibutuhkan).' }, { status: 400 });
    }

    if (!phone && orderId) {
      try {
        const SPREADSHEET_ID = '1fOiFNf62ujrr34y0uftMa-V69QvntSSh_lAtntUyTs4';
        const CREDENTIALS_PATH = path.join(process.cwd(), 'skyrent-dashboard-22f942009b59.json');
        
        const auth = new google.auth.GoogleAuth({
          keyFile: CREDENTIALS_PATH,
          scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
        });
        
        const sheets = google.sheets({ version: 'v4', auth });
        const ordersRes = await sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: 'Orders!A:E' });
        const rows = ordersRes.data.values || [];
        
        const orderRow = rows.find(row => row[0] === orderId);
        if (orderRow && orderRow[4]) {
          phone = String(orderRow[4]).trim();
        } else {
          return NextResponse.json({ success: false, error: 'Nomor HP tidak ditemukan di database untuk Order ID tersebut.' }, { status: 404 });
        }
      } catch (err: any) {
        console.error('Error fetching phone from DB:', err);
        return NextResponse.json({ success: false, error: 'Gagal mengambil nomor HP dari database.' }, { status: 500 });
      }
    }

    if (phone) {
      phone = String(phone).trim().replace(/\D/g, '');
      if (phone.startsWith('0')) {
        phone = '62' + phone.substring(1);
      } else if (phone.startsWith('8')) {
        phone = '62' + phone;
      }
    }

    // 1. Simpan file PDF secara lokal
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    // Gunakan folder kustom dari .env jika ada, jika tidak gunakan folder default 'Invoices' di proyek
    const invoicesDir = process.env.INVOICE_SAVE_PATH 
      ? process.env.INVOICE_SAVE_PATH 
      : path.join(process.cwd(), 'Invoices');
    
    
    // Pastikan folder Invoices ada
    try {
      await mkdir(invoicesDir, { recursive: true });
    } catch (e) {
      // Abaikan jika folder sudah ada
    }
    
    const filePath = path.join(invoicesDir, filename);
    await writeFile(filePath, buffer);

    // 2. Kirim ke WhatsApp Web Lokal (wa-server.js) menggunakan JSON
    const fileBase64 = buffer.toString('base64');
    const mimetype = file.type || 'application/pdf';

    const payload = {
      target: phone,
      message: message,
      filename: filename,
      file_base64: fileBase64,
      mimetype: mimetype
    };
    
    // Kita panggil API wa-server.js yang berjalan di port 3001
    const res = await fetch('http://localhost:3001/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const result = await res.json();

    if (result.success) {
      return NextResponse.json({ success: true, detail: result });
    } else {
      return NextResponse.json({ success: false, error: result.error || 'Gagal mengirim pesan via WA Bot Lokal.' });
    }

  } catch (error: any) {
    console.error('WhatsApp API Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
