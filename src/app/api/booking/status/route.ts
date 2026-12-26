import { NextResponse } from 'next/server';
import { LookupError, lookupBooking, normalizeCode, recordQris } from '@/lib/orders/lookup';
import { codeFromTransaction, midtransReady, readQris, type PaymentState } from '@/lib/orders/payment';
import { rateLimited, recordCodeMiss, TOO_MANY, tooManyCodeMisses } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

/**
 * Landing: status bayar satu pesanan (RNT- atau TRP-).
 * Selama QR tampil, halaman bertanya tiap beberapa detik dengan `ref` (ID transaksi QRIS). Itu dijawab dari Midtrans
 * tanpa membaca sheet, karena Google membatasi 60 pembacaan per menit untuk seluruh website.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = normalizeCode(searchParams.get('orderId'));
  const ref = searchParams.get('ref') ?? '';

  if (tooManyCodeMisses(request) || rateLimited(request, 'status', 300, 10 * 60_000)) {
    return NextResponse.json({ success: false, error: TOO_MANY }, { status: 429 });
  }

  try {
    // ref harus milik pesanan ini, supaya tidak bisa memakai pembayaran pesanan lain.
    if (codeFromTransaction(ref) === code && midtransReady()) {
      const { state, nominal } = await readQris(ref);
      if (state === 'pending') return NextResponse.json({ success: true, status: state });
      if (state === 'paid') await recordQris(code, nominal, ref);
      // QR yang batal belum tentu pesanannya belum dibayar: admin bisa sudah menandai transfernya masuk.
    }
    const { status, canPay } = await lookupBooking(code);
    const state: PaymentState = status === 'paid' || status === 'done' ? 'paid' : canPay && !ref ? 'pending' : 'failed';
    return NextResponse.json({ success: true, status: state });
  } catch (error) {
    if (error instanceof LookupError) {
      if (error.status === 404) recordCodeMiss(request);
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('Gagal cek status pembayaran:', error);
    return NextResponse.json({ success: false, error: 'Status belum bisa dicek. Coba lagi sebentar.' }, { status: 502 });
  }
}
