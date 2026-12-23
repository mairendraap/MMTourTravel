import { NextResponse } from 'next/server';
import { LookupError, lookupBooking, normalizeCode } from '@/lib/orders/lookup';
import { rateLimited, recordCodeMiss, TOO_MANY, tooManyCodeMisses } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

/** Landing: cek pesanan dengan kode booking. */
export async function POST(request: Request) {
  const { code, ref } = await request.json().catch(() => ({}));
  // Longgar karena halaman mengecek berkala selama QR tampil. Yang dibatasi ketat adalah kode yang salah.
  if (tooManyCodeMisses(request) || rateLimited(request, 'lookup', 200, 10 * 60_000)) {
    return NextResponse.json({ success: false, error: TOO_MANY }, { status: 429 });
  }
  try {
    const booking = await lookupBooking(normalizeCode(code), String(ref ?? ''));
    return NextResponse.json({ success: true, booking });
  } catch (error) {
    if (error instanceof LookupError && error.status === 404) recordCodeMiss(request);
    if (error instanceof LookupError) return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    console.error('Gagal cek pesanan:', error);
    return NextResponse.json({ success: false, error: 'Pesanan belum bisa dicek. Coba lagi sebentar.' }, { status: 502 });
  }
}
