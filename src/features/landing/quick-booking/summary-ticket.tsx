"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import gearPhoto from "@/assets/images/sections/gear-photo.jpg";
import { packages } from "@/content/packages";
import { SAMPLE_BOOKING_CODE } from "@/content/site";
import { useBooking } from "@/hooks/use-booking";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";
import { photoPosition } from "./photo-position";

const text = {
  label: loc("Ringkasan pesanan", "Booking summary"),
  code: loc("Kode booking", "Booking code"),
  date: loc("Tanggal", "Date"),
  duration: loc("Lama sewa", "Duration"),
  people: loc("Peserta", "People"),
  perPerson: loc("Per orang", "Per person"),
  gear: loc("Alat", "Items"),
  noGear: loc("belum ada", "nothing yet"),
};

const photos = [
  ...packages.map((tour) => ({ id: tour.id, src: tour.images.photo, position: photoPosition[tour.id] })),
  { id: "gear", src: gearPhoto, position: "" },
];

export function SummaryTicket() {
  const { lang, t } = useLang();
  const { booking, summary } = useBooking();
  const { isGear, tour } = summary;

  const facts = [
    { label: text.code, value: SAMPLE_BOOKING_CODE },
    { label: text.date, value: booking.date ? formatDate(booking.date, lang) : "" },
    { label: isGear ? text.duration : text.people, value: summary.amountLabel },
    !isGear && { label: text.perPerson, value: formatRupiah(tour.pricePerPerson) },
    (isGear || summary.gearNames) && {
      label: text.gear,
      value: summary.gearNames || t(text.noGear),
    },
  ].filter((fact) => !!fact);

  return (
    <aside aria-label={t(text.label)} className="flex flex-col overflow-hidden rounded-2xl bg-sand">
      {/* Foto mengisi sisa tinggi, supaya tiket selalu sama tinggi dengan form di kirinya. */}
      <div className="relative min-h-50 flex-1">
        {photos.map(({ id, src, position }) => (
          <Image
            key={id}
            src={src}
            alt=""
            fill
            sizes="(max-width: 860px) 100vw, 400px"
            className={cn(
              "object-cover transition-[opacity,scale] duration-700 ease-glide",
              position,
              id !== (isGear ? "gear" : tour.id) && "scale-106 opacity-0",
            )}
          />
        ))}
      </div>
      <div aria-hidden="true" className="perforation" style={{ "--notch": "var(--color-ocean)" } as CSSProperties} />
      <div className="px-7 pt-2 pb-7">
        <h3 key={summary.title} className="mb-5 animate-swap-in text-3xl/[1.1] font-extrabold tracking-[-.03em] text-ocean">{summary.title}</h3>
        <dl className="grid grid-cols-2 gap-4">
          {facts.map((fact) => (
            <div key={fact.label.id}>
              <dt className="text-sm text-slate">{t(fact.label)}</dt>
              <dd className="font-semibold wrap-anywhere">{fact.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap items-baseline justify-between gap-x-3 border-t-2 border-ocean pt-4.5">
          <span>Total</span>
          <strong className="font-display text-[clamp(28px,2.6vw,38px)] leading-tight font-extrabold tracking-[-.035em] whitespace-nowrap text-ocean">
            {formatRupiah(summary.total)}
          </strong>
        </div>
      </div>
    </aside>
  );
}
