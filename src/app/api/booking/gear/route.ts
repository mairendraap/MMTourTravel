import { NextResponse } from 'next/server';
import { rateLimited, TOO_MANY } from '@/lib/rate-limit';
import { createWebGearOrder, OrderInputError, type WebGearOrderInput } from '@/lib/orders/web-gear-order';

export const dynamic = 'force-dynamic';

/** Landing: membuat pesanan sewa alat (status Book) dari isi keranjang. */
export async function POST(request: Request) {
  // Setiap pesanan menahan stok, jadi dibatasi supaya katalog tidak bisa dihabiskan satu orang.
  if (rateLimited(request, 'gear-booking', 10, 10 * 60_000)) {
    return NextResponse.json({ success: false, error: TOO_MANY }, { status: 429 });
  }

  let input: WebGearOrderInput;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Data pesanan tidak terbaca.' }, { status: 400 });
  }

  try {
    const order = await createWebGearOrder(input);
    return NextResponse.json({ success: true, ...order });
  } catch (error) {
    if (error instanceof OrderInputError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('Gagal membuat pesanan dari website:', error);
    return NextResponse.json(
      { success: false, error: 'Pesanan belum bisa dibuat. Coba lagi sebentar atau pesan lewat WhatsApp.' },
      { status: 500 },
    );
  }
}
