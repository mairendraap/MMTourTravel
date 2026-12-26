"use client";

import { useState } from "react";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { formatDate, formatMonthYear, getCalendarMonth } from "@/lib/date";
import { loc } from "@/lib/localized";

const MAX_MONTHS_AHEAD = 11;

const weekdays = {
  id: ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
};

const text = {
  previous: loc("Bulan sebelumnya", "Previous month"),
  next: loc("Bulan berikutnya", "Next month"),
  full: loc("penuh", "full"),
};

const monthsFromNow = (iso: string) => {
  const [year, month] = iso.split("-").map(Number);
  const now = new Date();
  const ahead = (year - now.getFullYear()) * 12 + month - 1 - now.getMonth();
  return ahead > 0 ? Math.min(MAX_MONTHS_AHEAD, ahead) : 0;
};

interface Props {
  value: string;
  onChange: (iso: string) => void;
  className?: string;
  /** Tanggal yang sudah penuh: dicoret dan tidak bisa dipilih */
  isFull?: (iso: string) => boolean;
}

export function DatePicker({ value, onChange, className, isFull }: Props) {
  const { lang, t } = useLang();
  // Dibuka di bulan tanggal yang sudah dipilih.
  const [month, setMonth] = useState(() => monthsFromNow(value));
  const { first, days } = getCalendarMonth(month);
  const arrow = "size-11 rounded-full bg-mist text-[22px] leading-none";

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3 text-ocean">
        <h3 className="text-2xl leading-tight font-extrabold tracking-[-.03em]">
          {formatMonthYear(first, lang)}
        </h3>
        <div className="flex gap-1">
          <button type="button" className={arrow} aria-label={t(text.previous)} onClick={() => setMonth(Math.max(0, month - 1))}>
            ‹
          </button>
          <button type="button" className={arrow} aria-label={t(text.next)} onClick={() => setMonth(Math.min(MAX_MONTHS_AHEAD, month + 1))}>
            ›
          </button>
        </div>
      </div>
      <div key={month} className={cn("grid animate-swap-in grid-cols-7 gap-1 text-ink", className)}>
        {weekdays[lang].map((weekday) => (
          <span key={weekday} className="py-1.5 text-center text-sm text-slate">
            {weekday}
          </span>
        ))}
        {days.map((day, index) => {
          if (!day) return <span key={`kosong-${index}`} />;
          const full = !day.disabled && !!isFull?.(day.iso);
          return (
            <button
              key={day.iso}
              type="button"
              disabled={day.disabled || full}
              aria-pressed={day.iso === value}
              aria-label={full ? `${formatDate(day.iso, lang)}, ${t(text.full)}` : formatDate(day.iso, lang)}
              onClick={() => onChange(day.iso)}
              className={cn(
                "h-11.5 rounded-[10px] bg-mist font-sans font-medium transition-colors duration-250 not-disabled:hover:bg-sky disabled:bg-transparent disabled:text-[#6b7880]",
                full && "line-through decoration-2",
                day.iso === value && "bg-ocean font-bold text-white not-disabled:hover:bg-ocean",
                day.iso === value && full && "bg-[#8c1d18]",
              )}
            >
              {day.day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
