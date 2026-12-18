"use client";

import { useRouter } from "next/navigation";
import { useBooking } from "@/hooks/use-booking";
import { useBookingStore } from "@/stores/booking-store";

/** Dua cara menyelesaikan pesanan. Keduanya hanya jalan kalau datanya lengkap. */
export const useSubmitBooking = () => {
  const router = useRouter();
  const setStatus = useBookingStore((state) => state.setStatus);
  const { errors, whatsappUrl } = useBooking();

  return {
    errors,
    whatsappUrl,
    goToPayment: () => {
      setStatus("draft");
      router.push("/pesan/pembayaran", { transitionTypes: ["nav-forward"] });
    },
    /** Dipanggil saat tautan WhatsApp diklik. Chat terbuka di tab baru. */
    confirmByWhatsapp: () => {
      setStatus("waiting");
      router.push("/pesan/tiket", { transitionTypes: ["nav-forward"] });
    },
  };
};
