"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useBooking } from "@/hooks/use-booking";
import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { createTourBooking, PaymentError } from "@/lib/payment";
import { saveLastCode } from "@/lib/saved-lookup";
import { orderKey, selectPlacedOrder, useBookingStore } from "@/stores/booking-store";

const text = {
  failed: loc("Pesanan belum terkirim. Coba lagi.", "Your booking wasn't sent. Please try again."),
};

/**
 * Cara menyelesaikan pesanan. Semuanya hanya jalan kalau datanya lengkap.
 * Paket wisata: pesanan dikirim ke server dan menunggu konfirmasi admin, dibayar nanti lewat cek pesanan.
 * Sewa alat: lanjut ke halaman bayar.
 * `whatsappUrl` hanya untuk bertanya dulu, tidak membuat pesanan.
 */
export const useSubmitBooking = () => {
  const router = useRouter();
  const { t } = useLang();
  const setStatus = useBookingStore((state) => state.setStatus);
  const setOrder = useBookingStore((state) => state.setOrder);
  const placed = useBookingStore(selectPlacedOrder);
  const { booking, errors, whatsappUrl } = useBooking();
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  // Klik kedua bisa datang sebelum tombol sempat nonaktif.
  const inFlight = useRef(false);

  const toTicket = () => router.push("/pesan/tiket", { transitionTypes: ["nav-forward"] });

  const sendTourBooking = async () => {
    // Pesanan yang sama sudah terkirim (misalnya kembali dari tiket): jangan kirim dua kali.
    if (placed) {
      setStatus("waiting");
      return toTicket();
    }
    if (inFlight.current) return;
    inFlight.current = true;
    setSending(true);
    setSendError("");
    try {
      const { code, total } = await createTourBooking(booking);
      setOrder({ id: code, total, key: orderKey(booking) });
      saveLastCode(code);
      setStatus("waiting");
      toTicket();
    } catch (cause) {
      setSendError(cause instanceof PaymentError ? cause.message : t(text.failed));
      inFlight.current = false;
      setSending(false);
    }
  };

  return {
    errors,
    whatsappUrl,
    sending,
    sendError,
    /** Tombol utama: kirim pesanan paket wisata, atau lanjut bayar sewa alat. */
    submit: () => {
      if (booking.mode === "tour") return void sendTourBooking();
      setStatus("draft");
      router.push("/pesan/pembayaran", { transitionTypes: ["nav-forward"] });
    },
  };
};
