import { NextResponse } from 'next/server';
import { bankAccount, chargeQris, midtransReady, readOrder } from '@/lib/orders/payment';

export const dynamic = 'force-dynamic';

/** Landing: menyiapkan cara bayar untuk pesanan yang sudah dibuat. Nominal selalu dari sheet. */
export async function POST(request: Request) {
  const { orderId, method } = await request.json().catch(() => ({}));
  if (typeof orderId !== 'string' || !orderId.startsWith('RNT-') || (method !== 'qris' && method !== 'transfer')) {
    return NextResponse.json({ success: false, error: 'Permintaan tidak valid.' }, { status: 400 });
  }

  try {
    const order = await readOrder(orderId);
    if (!order) return NextResponse.json({ success: false, error: 'Pesanan tidak ditemukan.' }, { status: 404 });
    if (order.paymentStatus.toLowerCase() === 'lunas') {
      return NextResponse.json({ success: true, method, paid: true, total: order.total });
    }

    if (method === 'transfer') {
      return NextResponse.json({ success: true, method, total: order.total, bank: bankAccount() });
    }

    if (!midtransReady()) {
      return NextResponse.json({ success: true, method, total: order.total, unavailable: true });
    }
    const qris = await chargeQris(order);
    return NextResponse.json({ success: true, method, total: order.total, ...qris });
  } catch (error) {
    console.error('Gagal menyiapkan pembayaran:', error);
    return NextResponse.json({ success: false, error: 'Pembayaran belum bisa disiapkan. Coba lagi sebentar.' }, { status: 502 });
  }
}
