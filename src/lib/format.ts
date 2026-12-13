import type { Lang } from "@/types";

const NBSP = " ";

export const formatRupiah = (amount: number) =>
  `Rp${NBSP}${amount.toLocaleString("id-ID")}`;

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

export const formatDays = (count: number, lang: Lang) =>
  lang === "en" ? plural(count, "day", "days") : `${count} hari`;

export const formatPeople = (count: number, lang: Lang) =>
  lang === "en" ? plural(count, "person", "people") : `${count} orang`;

export const formatItems = (count: number, lang: Lang) =>
  lang === "en" ? plural(count, "item", "items") : `${count} alat`;
