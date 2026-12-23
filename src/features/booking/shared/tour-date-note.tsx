"use client";

import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { useTourDates } from "./use-tour-dates";

const text = {
  full: loc("Tanggal ini sudah penuh. Pilih tanggal lain.", "This date is full. Please pick another one."),
  few: loc("Tempat di tanggal ini tinggal {n} orang.", "Only {n} spots left on this date."),
  legend: loc("Tanggal yang dicoret sudah penuh.", "Crossed-out dates are full."),
};

/** Keterangan kuota di bawah kalender paket wisata. */
export function TourDateNote({ className }: { className?: string }) {
  const { t } = useLang();
  const { isFull, selectedLeft, people } = useTourDates();
  if (!isFull) return null;

  const message =
    selectedLeft === 0
      ? t(text.full)
      : selectedLeft !== null && selectedLeft < Math.max(people, 10)
        ? t(text.few).replace("{n}", String(selectedLeft))
        : t(text.legend);
  const warn = selectedLeft !== null && selectedLeft < people;

  return (
    <p role={warn ? "alert" : undefined} className={className ?? "mt-3 text-sm text-slate"} data-warn={warn || undefined}>
      {warn ? <strong className="font-semibold text-[#8c1d18]">{message}</strong> : message}
    </p>
  );
}
