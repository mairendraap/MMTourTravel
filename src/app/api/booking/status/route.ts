import { NextResponse } from 'next/server';
import { midtransReady, readOrder, syncQrisPayment, type PaymentState } from '@/lib/orders/payment';
import { recordCodeMiss, TOO_MANY, tooManyCodeMisses } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

/**
 * Landing: status bayar satu pesanan. Kalau ada QR Midtrans (ref), statusnya juga dicek langsung ke Midtrans,
 * jadi tetap jalan walau webhook belum sampai (misalnya saat dijalankan di komputer sendiri).
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderId = searchParams.get('orderId') ?? '';
  const ref = searchParams.get('ref') ?? '';
  if (!orderId.startsWith('RNT-')) {
    return NextResponse.json({ success: false, error: 'orderId tidak valid.' }, { status: 400 });
  }

  if (tooManyCodeMisses(request)) return NextResponse.json({ success: false, error: TOO_MANY }, { status: 429 });

  try {
    const order = await readOrder(orderId);
    if (!order) {
      recordCodeMiss(request);
      return NextResponse.json({ success: false, error: 'Pesanan tidak ditemukan.' }, { status: 404 });
    }

    let status: PaymentState = order.paymentStatus.toLowerCase() === 'lunas' ? 'paid' : 'pending';
    // ref harus milik order ini, supaya tidak bisa memakai pembayaran order lain.
    if (status === 'pending' && ref.startsWith(`${orderId}-`) && midtransReady()) {
      status = await syncQrisPayment({ ...order, total: order.due }, ref);
    }
    return NextResponse.json({ success: true, status });
  } catch (error) {
    console.error('Gagal cek status pembayaran:', error);
    return NextResponse.json({ success: false, error: 'Status belum bisa dicek. Coba lagi sebentar.' }, { status: 502 });
  }
}
