import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import { chargeQris, midtransReady } from '@/lib/orders/payment';

const reply = (error: string, status: number) => NextResponse.json({ success: false, error }, { status });

/** Kasir: QRIS untuk nominal yang diketik di dashboard (DP, pelunasan, atau tambahan alat). */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const { orderId, grossAmount, customerName, customerPhone } = await request.json().catch(() => ({}));
  const total = Math.round(Number(grossAmount));
  if (!orderId || !(total > 0)) return reply('orderId dan grossAmount diperlukan', 400);
  if (!midtransReady()) return reply('QRIS belum aktif. Isi kunci Midtrans di .env.local.', 503);

  try {
    const qris = await chargeQris({ orderId: String(orderId), total, customerName, customerPhone }, { cashier: true });
    return NextResponse.json({ success: true, ...qris });
  } catch (error) {
    console.error('Gagal membuat QRIS kasir:', error);
    return reply('QRIS gagal dibuat. Coba lagi.', 502);
  }
}
