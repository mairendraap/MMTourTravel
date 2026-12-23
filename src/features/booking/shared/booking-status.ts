import { loc } from "@/lib/localized";
import type { LookedUpBooking } from "@/lib/payment";
import type { Localized } from "@/types";

interface StatusText {
  label: Localized;
  /** Judul besar di halaman cek pesanan */
  headline: Localized;
  message: Localized;
  badge: string;
}

const pending = "bg-[#ffe9c7] text-[#6b3f00]";
const good = "bg-[#ddf0e3] text-[#0b5d2b]";
const bad = "bg-[#fbe9e7] text-[#8c1d18]";

/** Teks dan warna tiap status pesanan. */
export const bookingStatus: Record<LookedUpBooking["status"], StatusText> = {
  waiting: {
    label: loc("Menunggu konfirmasi", "Waiting for confirmation"),
    headline: loc("Sedang kami cek.", "We're checking it."),
    message: loc(
      "Admin mengecek ketersediaan lalu mengabari lewat WhatsApp. Setelah dikonfirmasi, tombol bayar muncul di sini.",
      "We're checking availability and will reply on WhatsApp. Once confirmed, the pay button appears here.",
    ),
    badge: pending,
  },
  unpaid: {
    label: loc("Belum bayar", "Not paid yet"),
    headline: loc("Tinggal bayar.", "Just one payment left."),
    message: loc(
      "Pesanan Anda sudah tercatat. Setelah pembayaran masuk, tiket ini berubah jadi Lunas.",
      "Your booking is in. Once the payment arrives, this ticket turns to Paid.",
    ),
    badge: pending,
  },
  paid: {
    label: loc("Lunas", "Paid"),
    headline: loc("Tiket Anda siap.", "Your ticket is ready."),
    message: loc(
      "Pembayaran sudah kami terima. Tunjukkan tiket ini saat dijemput atau mengambil alat.",
      "Payment received. Show this ticket at pick-up.",
    ),
    badge: good,
  },
  rejected: {
    label: loc("Ditolak", "Declined"),
    headline: loc("Belum bisa kami terima.", "We can't take this one."),
    message: loc(
      "Maaf, pesanan ini tidak bisa kami terima. Coba tanggal lain atau tanya admin.",
      "Sorry, we can't accept this booking. Try another date or ask our admin.",
    ),
    badge: bad,
  },
  cancelled: {
    label: loc("Dibatalkan", "Cancelled"),
    headline: loc("Pesanan dibatalkan.", "Booking cancelled."),
    message: loc("Pesanan ini sudah dibatalkan.", "This booking has been cancelled."),
    badge: bad,
  },
  done: {
    label: loc("Selesai", "Completed"),
    headline: loc("Terima kasih!", "Thank you!"),
    message: loc("Pesanan ini sudah selesai. Sampai ketemu lagi.", "This booking is complete. See you again."),
    badge: good,
  },
};
