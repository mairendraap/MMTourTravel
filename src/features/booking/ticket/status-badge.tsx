"use client";

import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { loc } from "@/lib/localized";
import { useBookingStore } from "@/stores/booking-store";

const text = {
  paid: loc("Lunas", "Paid"),
  waiting: loc("Menunggu konfirmasi", "Waiting for confirmation"),
};

export function StatusBadge() {
  const { t } = useLang();
  const paid = useBookingStore((state) => state.status === "paid");

  return (
    <span
      role="status"
      className={cn(
        "self-center rounded-full px-3.5 py-2 text-[15px]/[1.3] font-bold lg:self-start",
        paid ? "bg-[#ddf0e3] text-[#0b5d2b]" : "bg-[#ffe9c7] text-[#6b3f00]",
      )}
    >
      {t(paid ? text.paid : text.waiting)}
    </span>
  );
}
