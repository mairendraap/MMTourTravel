import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import { readQris } from '@/lib/orders/payment';

export const dynamic = 'force-dynamic';

/** Kasir: status satu transaksi QRIS. Pencatatannya dilakukan saat kasir menyimpan pesanan. */
export async function GET(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const id = new URL(request.url).searchParams.get('orderId');
  if (!id) return NextResponse.json({ success: false, error: 'orderId diperlukan' }, { status: 400 });

  try {
    const { state } = await readQris(id);
    return NextResponse.json({ success: true, status: state });
  } catch (error) {
    console.error('Gagal cek status QRIS kasir:', error);
    return NextResponse.json({ success: false, error: 'Status belum bisa dicek.' }, { status: 502 });
  }
}
