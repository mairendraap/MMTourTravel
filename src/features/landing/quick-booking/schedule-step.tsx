"use client";

import { BigCounter } from "@/components/ui/big-counter";
import { DatePicker } from "@/components/ui/date-picker";
import { TourDateNote } from "@/features/booking/shared/tour-date-note";
import { useTourDates } from "@/features/booking/shared/use-tour-dates";
import { useAmount } from "@/features/booking/shared/use-amount";
import { useBookingStore } from "@/stores/booking-store";
import { StepTitle } from "./step-title";

export function ScheduleStep() {
  const date = useBookingStore((state) => state.date);
  const setDate = useBookingStore((state) => state.setDate);
  const amount = useAmount();
  const { isFull } = useTourDates();

  return (
    <div className="grid gap-[clamp(28px,4vw,56px)] md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div>
        <DatePicker value={date} onChange={setDate} isFull={isFull} />
        <TourDateNote />
      </div>
      <div>
        <StepTitle>{amount.title}</StepTitle>
        <div className="mt-5">
          <BigCounter
            value={amount.value}
            label={amount.title}
            onChange={amount.change}
            className="text-[72px] md:max-lg:text-[56px]"
          />
        </div>
        <p className="mt-5 text-slate">{amount.hint}</p>
      </div>
    </div>
  );
}
