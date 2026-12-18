"use client";

import type { CSSProperties } from "react";
import { TicketPoster } from "@/features/booking/shared/ticket-poster";
import { useBooking } from "@/hooks/use-booking";
import { useLang } from "@/hooks/use-lang";
import { formatDayMonth } from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";
import { StatusBadge } from "./status-badge";

const text = {
  date: loc("Tanggal", "Date"),
  duration: loc("Lama sewa", "Duration"),
  people: loc("Peserta", "People"),
  pickup: loc("Dijemput", "Pick-up"),
  bookedBy: loc("Nama pemesan", "Booked by"),
  gear: loc("Alat", "Gear"),
  code: loc("Kode booking", "Booking code"),
};

/** Tiket dengan sobekan berisi kode booking dan status. */
export function TicketPass() {
  const { lang, t } = useLang();
  const { booking, summary, code } = useBooking();
  const { contact, date } = booking;
  const pickup = [summary.tour.itinerary[0].time, contact.pickup.trim()].filter(Boolean).join(", ");

  const facts = [
    { label: text.date, value: `${formatDayMonth(date, lang)} ${date.slice(0, 4)}` },
    { label: summary.isGear ? text.duration : text.people, value: summary.amountLabel },
    !summary.isGear && { label: text.pickup, value: pickup },
    { label: text.bookedBy, value: contact.name },
    summary.gearNames && { label: text.gear, value: summary.gearNames },
  ].filter((fact) => !!fact);

  return (
    <div
      className="relative grid max-w-295 animate-ticket-slide overflow-hidden rounded-2xl bg-white text-ink sm:grid-cols-[minmax(0,240px)_minmax(0,1fr)] lg:ticket-notches lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)_var(--stub)]"
      style={{ "--stub": "264px" } as CSSProperties}
    >
      <TicketPoster variant="pass" />
      <div className="px-5.5 py-6 sm:px-8 sm:py-7.5">
        <h2 className="text-[clamp(26px,2.6vw,36px)]/[1.05] font-extrabold tracking-[-.04em] text-ocean">
          {summary.title}
        </h2>
        <dl className="mt-5.5 grid grid-cols-2 gap-x-6 gap-y-4">
          {facts.map((fact) => (
            <div key={fact.label.id}>
              <dt className="text-sm text-slate">{t(fact.label)}</dt>
              <dd className="font-semibold wrap-anywhere">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-6 border-t-2 border-dashed border-[#8c9aa0] p-5.5 sm:col-span-full sm:px-6 sm:py-7.5 lg:col-span-1 lg:flex-col lg:items-stretch lg:border-t-0 lg:border-l-2">
        <StatusBadge />
        {code && (
          <div>
            <span className="text-sm text-slate">{t(text.code)}</span>
            {/* Kode dari server lebih panjang (RNT-1234567-2612), jadi dipecah per bagian. */}
            <strong className="block font-display text-[clamp(28px,3vw,40px)]/[.95] font-extrabold tracking-[-.05em] text-ocean">
              {code.split("-").map((part, index, parts) => (
                <span key={index} className="block">
                  {part}
                  {index < parts.length - 1 && <span className="sr-only">-</span>}
                </span>
              ))}
            </strong>
          </div>
        )}
        <div>
          <span className="text-sm text-slate">Total</span>
          <strong className="block font-display text-[22px] font-extrabold tracking-[-.03em] whitespace-nowrap">
            {formatRupiah(summary.total)}
          </strong>
        </div>
      </div>
    </div>
  );
}
