import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ADMIN_HINT_COOKIE } from '@/lib/admin-hint';
import { ADMIN_COOKIE, createSession, sameText, SESSION_SECONDS } from '@/lib/admin-session';
import { getSpreadsheetId, sheetsApi } from '@/lib/google-sheets';
import { countHits, recordHit } from '@/lib/rate-limit';

const WINDOW_MS = 15 * 60_000;
/** PIN pendek mudah ditebak, jadi percobaan salah dibatasi per alamat IP dan untuk seluruh situs. */
const MAX_PER_IP = 5;
const MAX_TOTAL = 40;

export async function POST(request: Request) {
  try {
    const { pin } = await request.json().catch(() => ({}));
    if (typeof pin !== 'string' || !pin.trim()) {
      return NextResponse.json({ success: false, error: 'PIN tidak boleh kosong.' }, { status: 400 });
    }

    if (countHits('login-salah', WINDOW_MS, request) >= MAX_PER_IP || countHits('login-salah-semua', WINDOW_MS) >= MAX_TOTAL) {
      return NextResponse.json({ success: false, error: 'Terlalu banyak PIN salah. Coba lagi 15 menit lagi.' }, { status: 429 });
    }
    // Dicatat sebelum PIN dicek, supaya percobaan yang dikirim bersamaan ikut terhitung.
    const forget = [recordHit('login-salah', request), recordHit('login-salah-semua')];

    // PIN ada di Credentials!A2, atau B2 kalau A2 kosong.
    const res = await sheetsApi().spreadsheets.values.get({ spreadsheetId: getSpreadsheetId(), range: 'Credentials!A2:B2' });
    const [row = []] = res.data.values ?? [];
    const correctPin = String(row[0] || row[1] || '').trim();
    if (!correctPin) {
      return NextResponse.json({ success: false, error: 'PIN belum dikonfigurasi di Google Sheets (Credentials!A2).' }, { status: 500 });
    }

    if (!sameText(pin.trim(), correctPin)) {
      return NextResponse.json({ success: false, error: 'PIN yang Anda masukkan salah.' }, { status: 401 });
    }

    forget.forEach((undo) => undo());
    const options = {
      sameSite: 'lax' as const,
      // Dashboard juga dibuka lewat http://IP:3000 di jaringan kantor, jadi Secure hanya dipasang saat HTTPS.
      secure: request.headers.get('x-forwarded-proto') === 'https',
      path: '/',
      maxAge: SESSION_SECONDS,
    };
    const cookieStore = await cookies();
    cookieStore.set(ADMIN_COOKIE, createSession(), { ...options, httpOnly: true });
    cookieStore.set(ADMIN_HINT_COOKIE, '1', options);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ success: false, error: 'Terjadi kesalahan sistem.' }, { status: 500 });
  }
}
