import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import path from 'path';
import { writeFile, mkdir } from 'fs/promises';
import { google } from 'googleapis';
import { getSpreadsheetId, googleCredentials } from '@/lib/google-sheets';

// Batas ukuran file nota yang dikirim ke WA (16 MB) agar tidak membebani memori server.
const MAX_FILE_BYTES = 16 * 1024 * 1024;
// Batas waktu menunggu WA bot lokal mengirim pesan (termasuk retry di sisi bot).
const WA_SEND_TIMEOUT_MS = 200000;

function sanitizeFilename(name: string, fallback = 'document.pdf') {
  const base = path.basename(String(name || '')).replace(/[\\/:*?"<>|\r\n]/g, '_').trim();
  return base || fallback;
}

async function fetchWaServer(endpoint: 'send' | 'status', init?: RequestInit) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WA_SEND_TIMEOUT_MS);
  try {
    return await fetch(`http://127.0.0.1:3001/${endpoint}`, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const formData = await request.formData();
    let phone = formData.get('phone') as string;
    const message = formData.get('message') as string;
    const file = formData.get('file') as File | null;
    const rawFilename = formData.get('filename') as string;
    const orderId = formData.get('orderId') as string;
    const filename = sanitizeFilename(rawFilename, 'document.pdf');

    if ((!phone && !orderId) || !message || !file || !filename) {
      console.error('Missing WA data:', { phone: !!phone, orderId: !!orderId, message: !!message, file: !!file, filename: !!filename });
      return NextResponse.json({ success: false, error: 'Data tidak lengkap (phone/orderId, message, file, filename dibutuhkan).' }, { status: 400 });
    }

    // Validasi ukuran file sebelum diproses
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { success: false, error: `File nota terlalu besar (${(file.size / 1024 / 1024).toFixed(1)} MB). Maksimal 16 MB.` },
        { status: 413 }
      );
    }

    if (!phone && orderId) {
      try {
        const SPREADSHEET_ID = getSpreadsheetId();

        const auth = new google.auth.GoogleAuth({
          ...googleCredentials(),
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

    // 1. Simpan file nota secara lokal untuk arsip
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
    try {
      await writeFile(filePath, buffer);
    } catch (saveErr: any) {
      // Jangan gagalkan pengiriman WA hanya karena gagal menyimpan arsip.
      console.error('Gagal menyimpan arsip nota:', saveErr?.message || saveErr);
    }

    // 2. Kirim ke WhatsApp Web Lokal (wa-server.js) menggunakan JSON
    const fileBase64 = buffer.toString('base64');
    // Deteksi mimetype dari filename jika file.type tidak tersedia
    const mimetype = file.type ||
      (filename.toLowerCase().endsWith('.pdf') ? 'application/pdf' :
        filename.toLowerCase().endsWith('.jpg') || filename.toLowerCase().endsWith('.jpeg') ? 'image/jpeg' :
          filename.toLowerCase().endsWith('.png') ? 'image/png' :
            'application/pdf');

    const payload = {
      target: phone,
      message: message,
      filename: filename,
      file_base64: fileBase64,
      mimetype: mimetype
    };

    // Panggil API wa-server.js yang berjalan di port 3001 dengan timeout
    let res: Response;
    try {
      res = await fetchWaServer('send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (fetchErr: any) {
      const isAbort = fetchErr?.name === 'AbortError';
      console.error('WA bot tidak dapat dihubungi:', fetchErr?.message || fetchErr);
      return NextResponse.json({
        success: false,
        error: isAbort
          ? 'Pengiriman WhatsApp timeout. Bot mungkin sedang sibuk / reconnect, coba lagi.'
          : 'Server WhatsApp Bot tidak aktif / tidak dapat dihubungi. Pastikan wa-server berjalan (port 3001).'
      }, { status: 503 });
    }

    // Baca respons dengan aman (bisa saja bukan JSON jika bot crash)
    let result: any = null;
    try {
      result = await res.json();
    } catch {
      const text = await res.text().catch(() => '');
      console.error('Respons WA bot bukan JSON:', res.status, text.slice(0, 300));
      return NextResponse.json({
        success: false,
        error: `Server WhatsApp Bot memberikan respons tidak valid (HTTP ${res.status}). Coba beberapa saat lagi.`
      }, { status: 502 });
    }

    if (result?.success) {
      return NextResponse.json({ success: true, detail: result });
    }

    return NextResponse.json({
      success: false,
      error: result?.error || `Gagal mengirim pesan via WA Bot (HTTP ${res.status}).`
    });
  } catch (error: any) {
    console.error('WhatsApp API Error:', error);
    return NextResponse.json({ success: false, error: error?.message || 'Terjadi kesalahan pada server.' }, { status: 500 });
  }
}
