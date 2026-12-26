import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin-auth';
import { cancelQris, markOrderPaid, readOrder } from '@/lib/orders/payment';

/**
 * Dashboard: transfer untuk sewa alat dari website sudah dicek admin → Lunas, dicatat di Cashflow.
 * Hanya untuk pesanan yang belum dibayar sama sekali. Yang sudah DP dilunasi lewat alur ambil alat.
 */
export async function PATCH(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ success: false, error: 'Silakan login dulu.' }, { status: 401 });

  const { orderId } = await request.json().catch(() => ({}));
  try {
    const order = typeof orderId === 'string' ? await readOrder(orderId) : null;
    if (!order) return NextResponse.json({ success: false, error: 'Pesanan tidak ditemukan.' }, { status: 404 });
    if (order.paymentStatus !== 'Booking' || order.status !== 'Book') {
      return NextResponse.json({ success: false, error: 'Pesanan ini sudah dibayar atau sudah diproses. Muat ulang halaman.' }, { status: 409 });
    }
    await markOrderPaid(order.orderId, { nominal: order.due, method: 'Transfer Bank' });
    await cancelQris(order.orderId);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Gagal mencatat transfer sewa alat:', error);
    return NextResponse.json({ success: false, error: 'Status belum bisa diubah. Coba lagi.' }, { status: 502 });
  }
}
