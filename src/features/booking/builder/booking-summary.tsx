"use client";

import type { CSSProperties } from "react";
import { TicketPoster } from "@/features/booking/shared/ticket-poster";
import { useBooking } from "@/hooks/use-booking";
import { useLang } from "@/hooks/use-lang";
import { formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";

const text = { label: loc("Ringkasan pesanan", "Booking summary") };

/** Tiket ringkasan yang totalnya berubah langsung. */
export function BookingSummary() {
  const { t } = useLang();
  const { booking, summary } = useBooking();

  return (
    <aside aria-label={t(text.label)} className="overflow-hidden rounded-2xl bg-white md:sticky md:top-26">
      <TicketPoster variant="summary" mode={booking.mode} packageId={booking.packageId} />
      <div
        aria-hidden="true"
        className="perforation -mt-px"
        style={{ "--notch": "var(--color-sand)" } as CSSProperties}
      />
      <div className="px-6.5 pt-1.5 pb-6.5">
        <h3 className="text-[28px]/[1.08] font-extrabold tracking-[-.035em] text-ocean">{summary.title}</h3>
        <p className="mt-1.5 text-slate">{summary.when}</p>
        <dl className="mt-4.5 text-[15px]">
          {summary.costLines.map((line) => (
            <div key={line.label} className="flex justify-between gap-x-4 py-1.5 max-xs:flex-wrap">
              <dt className="text-slate">{line.label}</dt>
              <dd className="font-semibold whitespace-nowrap">{line.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-3 flex items-baseline justify-between gap-x-3 border-t-2 border-ocean pt-3.5 max-xs:flex-wrap">
          <span>Total</span>
          <strong
            aria-live="polite"
            className="font-display text-[34px] leading-tight font-extrabold tracking-[-.04em] whitespace-nowrap text-ocean"
          >
            {formatRupiah(summary.total)}
          </strong>
        </div>
      </div>
    </aside>
  );
}
