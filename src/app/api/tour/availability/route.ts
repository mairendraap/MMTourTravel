import { NextResponse } from 'next/server';
import { isPackageId } from '@/content/packages';
import { packageAvailability } from '@/lib/tours/bookings';

export const dynamic = 'force-dynamic';

/** Landing: batas kuota dan jumlah terpakai untuk satu paket, dipakai kalender untuk menandai tanggal penuh. */
export async function GET(request: Request) {
  const packageId = new URL(request.url).searchParams.get('packageId');
  if (!isPackageId(packageId)) return NextResponse.json({ success: false, error: 'Paket tidak dikenal.' }, { status: 400 });
  try {
    return NextResponse.json({ success: true, limits: await packageAvailability(packageId) });
  } catch (error) {
    console.error('Gagal membaca kuota:', error);
    // Kalender tetap bisa dipakai; server tetap memeriksa kuota saat pesanan dibuat.
    return NextResponse.json({ success: false, error: 'Kuota belum bisa dibaca.' }, { status: 502 });
  }
}
