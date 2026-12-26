import { NextResponse } from 'next/server';
import { bankAccount, chargeQris, midtransReady, readOrder } from '@/lib/orders/payment';
import { rateLimited, recordCodeMiss, TOO_MANY, tooManyCodeMisses } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

/** Landing: menyiapkan cara bayar untuk pesanan yang sudah dibuat. Nominal selalu dari sheet. */
export async function POST(request: Request) {
  const { orderId, method } = await request.json().catch(() => ({}));
  if (typeof orderId !== 'string' || !orderId.startsWith('RNT-') || (method !== 'qris' && method !== 'transfer')) {
    return NextResponse.json({ success: false, error: 'Permintaan tidak valid.' }, { status: 400 });
  }

  if (tooManyCodeMisses(request) || rateLimited(request, 'lookup-pay', 20, 10 * 60_000)) {
    return NextResponse.json({ success: false, error: TOO_MANY }, { status: 429 });
  }

  try {
    const order = await readOrder(orderId);
    if (!order) {
      recordCodeMiss(request);
      return NextResponse.json({ success: false, error: 'Pesanan tidak ditemukan.' }, { status: 404 });
    }
    if (order.paymentStatus.toLowerCase() === 'lunas') {
      return NextResponse.json({ success: true, method, paid: true, total: order.total });
    }

    if (method === 'transfer') {
      return NextResponse.json({ success: true, method, total: order.due, bank: await bankAccount() });
    }

    if (!midtransReady()) {
      return NextResponse.json({ success: true, method, total: order.due, unavailable: true });
    }
    const qris = await chargeQris({ ...order, total: order.due });
    return NextResponse.json({ success: true, method, total: order.due, ...qris });
  } catch (error) {
    console.error('Gagal menyiapkan pembayaran:', error);
    return NextResponse.json({ success: false, error: 'Pembayaran belum bisa disiapkan. Coba lagi sebentar.' }, { status: 502 });
  }
}
