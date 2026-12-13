"use client";

import { SegmentedControl } from "@/components/ui/segmented-control";
import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { useBookingStore } from "@/stores/booking-store";

const text = {
  label: loc("Jenis pesanan", "Booking type"),
  tour: loc("Paket wisata", "Tours"),
  gear: loc("Sewa alat saja", "Gear only"),
};

export function ModeSwitch({ className }: { className?: string }) {
  const { t } = useLang();
  const mode = useBookingStore((state) => state.mode);
  const setMode = useBookingStore((state) => state.setMode);

  return (
    <SegmentedControl
      label={t(text.label)}
      value={mode}
      onChange={setMode}
      options={[
        { value: "tour", label: t(text.tour) },
        { value: "gear", label: t(text.gear) },
      ]}
      className={className}
    />
  );
}
