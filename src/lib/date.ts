import type { Lang } from "@/types";

const LOCALE: Record<Lang, string> = { id: "id-ID", en: "en-GB" };

const pad = (n: number) => String(n).padStart(2, "0");

/** Tanggal lokal ke "YYYY-MM-DD" (bukan UTC, supaya tidak bergeser sehari). */
export const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const fromIsoDate = (iso: string) => {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
};

export const isoDaysFromToday = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
};

/** Pesanan paling cepat untuk besok. */
export const isBookableDate = (iso: string) => iso > isoDaysFromToday(0);

const part = (
  date: Date,
  lang: Lang,
  options: Intl.DateTimeFormatOptions,
) => new Intl.DateTimeFormat(LOCALE[lang], options).format(date);

/** Minggu, 20 Desember */
export const formatDayMonth = (iso: string, lang: Lang) => {
  const date = fromIsoDate(iso);
  return `${part(date, lang, { weekday: "long" })}, ${date.getDate()} ${part(date, lang, { month: "long" })}`;
};

/** Minggu, 20 Des */
export const formatDayMonthShort = (iso: string, lang: Lang) => {
  const date = fromIsoDate(iso);
  const weekday = part(date, lang, {
    weekday: lang === "en" ? "short" : "long",
  });
  return `${weekday}, ${date.getDate()} ${part(date, lang, { month: "long" }).slice(0, 3)}`;
};

/** 20 Desember 2026 */
export const formatDate = (iso: string, lang: Lang) => {
  const date = fromIsoDate(iso);
  return `${date.getDate()} ${formatMonthYear(date, lang)}`;
};

/** Desember 2026 */
export const formatMonthYear = (date: Date, lang: Lang) =>
  `${part(date, lang, { month: "long" })} ${date.getFullYear()}`;

export interface CalendarDay {
  iso: string;
  day: number;
  disabled: boolean;
}

/** Isi kalender satu bulan, mulai Senin. `null` berarti kotak kosong. */
export const getCalendarMonth = (monthsFromNow: number) => {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() + monthsFromNow, 1);
  const leading = (first.getDay() + 6) % 7;
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();

  const days: (CalendarDay | null)[] = [
    ...Array<null>(leading).fill(null),
    ...Array.from({ length }, (_, index) => {
      const iso = toIsoDate(
        new Date(first.getFullYear(), first.getMonth(), index + 1),
      );
      return { iso, day: index + 1, disabled: !isBookableDate(iso) };
    }),
  ];
  return { first, days };
};
