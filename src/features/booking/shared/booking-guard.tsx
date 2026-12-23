"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useBooking } from "@/hooks/use-booking";
import { useBookingStore } from "@/stores/booking-store";

interface Props {
  page: "payment" | "ticket";
  children: ReactNode;
}

/**
 * Menjaga urutan halaman. Pesanan yang belum lengkap kembali ke /pesan,
 * pesanan yang sudah lunas langsung ke tiketnya. Halaman bayar hanya untuk sewa alat.
 */
export function BookingGuard({ page, children }: Props) {
  const router = useRouter();
  const ready = useBookingStore((state) => state.ready);
  const status = useBookingStore((state) => state.status);
  const mode = useBookingStore((state) => state.mode);
  const { errors } = useBooking();

  let redirectTo: string | null = null;
  if (errors.length > 0 || (page === "ticket" && status === "draft")) redirectTo = "/pesan";
  else if (page === "payment" && status === "paid") redirectTo = "/pesan/tiket";
  // Paket wisata dibayar setelah dikonfirmasi admin, lewat halaman cek pesanan.
  else if (page === "payment" && mode === "tour") redirectTo = status === "draft" ? "/pesan" : "/pesan/tiket";

  useEffect(() => {
    if (ready && redirectTo) router.replace(redirectTo, { transitionTypes: ["nav-forward"] });
  }, [ready, redirectTo, router]);

  if (!ready || redirectTo) return <div className="min-h-screen bg-ocean" />;
  return children;
}
