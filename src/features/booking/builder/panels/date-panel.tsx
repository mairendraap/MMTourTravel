"use client";

import { DatePicker } from "@/components/ui/date-picker";
import { TourDateNote } from "@/features/booking/shared/tour-date-note";
import { useTourDates } from "@/features/booking/shared/use-tour-dates";
import { useBookingStore } from "@/stores/booking-store";
import { Panel } from "./panel";

export function DatePanel() {
  const date = useBookingStore((state) => state.date);
  const setDate = useBookingStore((state) => state.setDate);
  const setOpenSlot = useBookingStore((state) => state.setOpenSlot);
  const { isFull } = useTourDates();

  const choose = (iso: string) => {
    setDate(iso);
    setOpenSlot("amount");
  };

  return (
    <Panel>
      <DatePicker value={date} onChange={choose} isFull={isFull} className="md:grid-cols-[repeat(7,52px)]" />
      <TourDateNote />
    </Panel>
  );
}
