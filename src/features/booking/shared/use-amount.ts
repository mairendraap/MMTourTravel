"use client";

import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { useBookingStore } from "@/stores/booking-store";

const text = {
  people: loc("Berapa orang?", "How many people?"),
  days: loc("Berapa hari?", "How many days?"),
  peopleHint: loc(
    "Minimal 2 orang. Datang sendiri? Tanya kami untuk gabung rombongan.",
    "Minimum 2 people. Travelling alone? Ask us to join a group.",
  ),
  daysHint: loc(
    "Jam ambil dan kembali diatur lewat WhatsApp.",
    "Pick-up and return times are arranged on WhatsApp.",
  ),
};

/** Jumlah yang ditanyakan: orang untuk paket wisata, hari untuk sewa alat. */
export const useAmount = () => {
  const { t } = useLang();
  const { mode, people, days, changePeople, changeDays } = useBookingStore();
  return mode === "gear"
    ? { value: days, change: changeDays, title: t(text.days), hint: t(text.daysHint) }
    : { value: people, change: changePeople, title: t(text.people), hint: t(text.peopleHint) };
};
