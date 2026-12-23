import { NextResponse } from 'next/server';
import { rateLimited } from '@/lib/rate-limit';
import { BookingInputError, createTourBooking } from '@/lib/tours/bookings';

export const dynamic = 'force-dynamic';

/** Landing: pesanan paket wisata baru. Statusnya Menunggu konfirmasi sampai admin menerimanya. */
export async function POST(request: Request) {
  if (rateLimited(request, 'tour-booking', 10, 10 * 60_000)) {
    return NextResponse.json({ success: false, error: 'Terlalu banyak pesanan dalam waktu singkat. Coba lagi nanti.' }, { status: 429 });
  }
  try {
    const result = await createTourBooking(await request.json());
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    if (error instanceof BookingInputError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('Gagal membuat pesanan paket:', error);
    return NextResponse.json(
      { success: false, error: 'Pesanan belum bisa dikirim. Coba lagi sebentar atau pesan lewat WhatsApp.' },
      { status: 500 },
    );
  }
}
