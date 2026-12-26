import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin-auth';
import { inTurn } from '@/lib/in-turn';
import { cancelQris } from '@/lib/orders/payment';
import { readSiteContent } from '@/lib/content/sheet-content';
import { computeLimits, findBooking, markBookingPaid, readBookings, readQuotaRows, updateBooking } from '@/lib/tours/bookings';

export const dynamic = 'force-dynamic';

const unauthorized = () => NextResponse.json({ success: false, error: 'Silakan login dulu.' }, { status: 401 });

/** Dashboard: semua pesanan paket wisata (terbaru dulu) beserta kuota. */
export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  try {
    const [bookings, quotas, { packages }] = await Promise.all([readBookings(), readQuotaRows(), readSiteContent()]);
    return NextResponse.json({
      success: true,
      packages: packages.map((tour) => ({ id: tour.id, name: tour.name.id })),
      bookings: bookings.reverse(),
      quotas: quotas.map((quota) => ({
        ...quota,
        used: computeLimits([quota], bookings).at(0)?.used ?? null,
      })),
    });
  } catch (error) {
    console.error('Gagal membaca pesanan trip:', error);
    return NextResponse.json({ success: false, error: 'Data belum bisa dibaca. Pastikan tab Bookings dan Kuota ada.' }, { status: 502 });
  }
}

/**
 * Dashboard: ubah status pesanan.
 * accept: Menunggu konfirmasi → Belum bayar. reject: → Ditolak (dengan alasan).
 * paid: transfer sudah dicek admin → Lunas. cancel: → Batal, kuota kembali.
 */
export async function PATCH(request: Request) {
  if (!(await isAdmin())) return unauthorized();
  const { code, action, remark = '' } = await request.json().catch(() => ({}));
  const booking = typeof code === 'string' ? await findBooking(code) : null;
  if (!booking) return NextResponse.json({ success: false, error: 'Pesanan tidak ditemukan.' }, { status: 404 });

  const allowed: Record<string, boolean> = {
    accept: booking.status === 'waiting',
    reject: booking.status === 'waiting' || booking.status === 'unpaid',
    paid: booking.status === 'unpaid',
    cancel: booking.status !== 'cancelled' && booking.status !== 'rejected',
  };
  if (!allowed[action]) {
    return NextResponse.json({ success: false, error: 'Aksi ini tidak berlaku untuk status pesanan sekarang.' }, { status: 409 });
  }

  try {
    if (action === 'paid') await markBookingPaid(booking.code, { nominal: booking.total, method: 'Transfer Bank' });
    else
      // Bergiliran dengan pencatatan pembayaran, supaya pembatalan tidak tertimpa status Lunas.
      await inTurn('bookings', () =>
        updateBooking(booking, {
          status: action === 'accept' ? 'unpaid' : action === 'reject' ? 'rejected' : 'cancelled',
          remark: String(remark).trim(),
        }),
      );
    // QR yang masih tampil di HP pelanggan tidak boleh bisa dibayar lagi.
    if (action !== 'accept') await cancelQris(booking.code);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Gagal mengubah pesanan trip:', error);
    return NextResponse.json({ success: false, error: 'Status belum bisa diubah. Coba lagi.' }, { status: 502 });
  }
}
