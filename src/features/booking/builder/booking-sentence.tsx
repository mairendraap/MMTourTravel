"use client";

import type { ReactNode } from "react";
import { getPackage } from "@/lib/content/site-content";
import { useBooking } from "@/hooks/use-booking";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { formatDayMonth, formatDayMonthShort } from "@/lib/date";
import { formatItems } from "@/lib/format";
import { loc } from "@/lib/localized";
import { useBookingStore, type SentenceSlot } from "@/stores/booking-store";

const text = {
  goTo: loc("Saya mau ke", "Take me to"),
  on: loc("hari", "on"),
  forPeople: loc("untuk", "for"),
  rent: loc("Saya mau sewa", "I want to rent"),
  from: loc("mulai", "from"),
  forDays: loc("selama", "for"),
  someGear: loc("beberapa alat", "some gear"),
  pickDate: loc("pilih tanggal", "pick a date"),
};

/** "Saya mau ke [Ijen] hari [Minggu, 20 Desember] untuk [2 orang]." */
export function BookingSentence({ color }: { color: string }) {
  const { lang, t } = useLang();
  const { booking, summary } = useBooking();
  const { isGear, gearCount } = summary;

  const gearLabel = gearCount > 0 ? formatItems(gearCount, lang) : t(text.someGear);
  const dateLabel = booking.date ? (
    <>
      <span className="max-md:hidden">{formatDayMonth(booking.date, lang)}</span>
      <span className="md:hidden">{formatDayMonthShort(booking.date, lang)}</span>
    </>
  ) : (
    t(text.pickDate)
  );

  return (
    <h1
      className="relative z-2 text-[min(8.6vw,56px)]/[1.24] font-extrabold tracking-[-.05em] md:text-[min(6.3vw,90px)]/[1.2]"
      style={{ color }}
    >
      <SentenceLine slot="what" lead={t(isGear ? text.rent : text.goTo)}>
        {isGear ? gearLabel : t(getPackage(booking.packageId).destination)}
      </SentenceLine>
      <SentenceLine slot="when" lead={t(isGear ? text.from : text.on)}>
        {dateLabel}
      </SentenceLine>
      <SentenceLine slot="amount" lead={t(isGear ? text.forDays : text.forPeople)}>
        {summary.amountLabel}
      </SentenceLine>
    </h1>
  );
}

interface LineProps {
  slot: Exclude<SentenceSlot, null>;
  lead: string;
  children: ReactNode;
}

function SentenceLine({ slot, lead, children }: LineProps) {
  const openSlot = useBookingStore((state) => state.openSlot);
  const setOpenSlot = useBookingStore((state) => state.setOpenSlot);
  const mode = useBookingStore((state) => state.mode);
  const open = openSlot === slot;

  return (
    <span className="flex flex-wrap items-center gap-x-[.24em]">
      <span>{lead}</span>{" "}
      <button
        type="button"
        onClick={() => setOpenSlot(open ? null : slot)}
        aria-expanded={open}
        className={cn(
          "my-[.05em] inline-flex items-center gap-[.16em] rounded-[.14em] px-[.16em] pt-[.02em] pb-[.08em] leading-[1.02] whitespace-nowrap transition-[rotate,background-color,color] duration-350 ease-spring hover:-rotate-[1.2deg]",
          open && "-rotate-[1.2deg] bg-ink text-white",
          !open && "bg-white",
          !open && (mode === "gear" ? "text-forest" : "text-ocean"),
        )}
      >
        {children}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn("mt-[.12em] size-[.36em] transition-transform duration-300", open && "rotate-180")}
        >
          <path d="M5 9l7 7 7-7" />
        </svg>
      </button>
    </span>
  );
}
