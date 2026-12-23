import { NextResponse } from 'next/server';
import { LookupError, normalizeCode, preparePaymentFor } from '@/lib/orders/lookup';
import { rateLimited, recordCodeMiss, TOO_MANY, tooManyCodeMisses } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

/** Landing: QRIS atau rekening transfer untuk pesanan yang sudah dikonfirmasi admin. */
export async function POST(request: Request) {
  const { code, method } = await request.json().catch(() => ({}));
  if (method !== 'qris' && method !== 'transfer') {
    return NextResponse.json({ success: false, error: 'Cara bayar tidak dikenal.' }, { status: 400 });
  }
  if (tooManyCodeMisses(request) || rateLimited(request, 'lookup-pay', 20, 10 * 60_000)) {
    return NextResponse.json({ success: false, error: TOO_MANY }, { status: 429 });
  }
  try {
    const info = await preparePaymentFor(normalizeCode(code), method);
    return NextResponse.json({ success: true, ...info });
  } catch (error) {
    if (error instanceof LookupError && error.status === 404) recordCodeMiss(request);
    if (error instanceof LookupError) return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    console.error('Gagal menyiapkan pembayaran:', error);
    return NextResponse.json({ success: false, error: 'Pembayaran belum bisa disiapkan. Coba lagi sebentar.' }, { status: 502 });
  }
}
