"use client";

import { useTourAvailability } from "@/hooks/use-tour-availability";
import { remainingSeats } from "@/lib/tours/quota";
import { useBookingStore } from "@/stores/booking-store";

/** Tanggal penuh dan sisa tempat untuk paket wisata yang sedang dipilih. Sewa alat tidak memakai kuota. */
export const useTourDates = () => {
  const mode = useBookingStore((state) => state.mode);
  const packageId = useBookingStore((state) => state.packageId);
  const date = useBookingStore((state) => state.date);
  const people = useBookingStore((state) => state.people);
  const limits = useTourAvailability(mode === "tour" ? packageId : null);

  const left = (iso: string) => (limits ? remainingSeats(limits, packageId, iso) : null);
  return {
    isFull: limits ? (iso: string) => left(iso) === 0 : undefined,
    /** Sisa tempat di tanggal terpilih, null kalau tidak dibatasi */
    selectedLeft: date ? left(date) : null,
    people,
  };
};
