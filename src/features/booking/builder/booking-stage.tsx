"use client";

import { SmoothSwap } from "@/components/ui/smooth-swap";
import { BookingNav } from "@/features/booking/shared/booking-nav";
import { getBookingColors } from "@/features/booking/shared/booking-theme";
import { ModeSwitch } from "@/features/booking/shared/mode-switch";
import { Scenery } from "@/features/booking/shared/scenery";
import { useBookingStore } from "@/stores/booking-store";
import { AmountPanel } from "./panels/amount-panel";
import { DatePanel } from "./panels/date-panel";
import { DestinationPanel } from "./panels/destination-panel";
import { GearPanel } from "./panels/gear-panel";
import { BookingSentence } from "./booking-sentence";

/** Panggung berwarna berisi kalimat pemesanan dan panel pilihannya. */
export function BookingStage({ onFinish }: { onFinish: () => void }) {
  const { mode, packageId, openSlot } = useBookingStore();
  const colors = getBookingColors(mode, packageId);

  return (
    <section
      className="px-gutter relative isolate flex min-h-[clamp(760px,62vw,1000px)] flex-col overflow-hidden transition-colors duration-700"
      style={{ backgroundColor: colors.background, color: colors.text }}
    >
      <Scenery className="z-0" />
      <BookingNav />
      <ModeSwitch className="relative z-2 mt-[clamp(8px,1.4vw,20px)] mb-[clamp(16px,2vw,28px)] self-start" />
      <BookingSentence color={colors.heading} />
      <SmoothSwap id={openSlot && (`${openSlot}-${mode}` as const)} className="relative z-3">
        {(panel) => {
          if (panel === "what-tour") return <DestinationPanel />;
          if (panel === "what-gear") return <GearPanel />;
          if (panel.startsWith("when")) return <DatePanel />;
          return <AmountPanel onFinish={onFinish} />;
        }}
      </SmoothSwap>
    </section>
  );
}
