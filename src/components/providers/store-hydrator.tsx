"use client";

import { useEffect } from "react";
import { useBookingStore } from "@/stores/booking-store";
import { useLanguageStore } from "@/stores/language-store";

/** Memuat pilihan yang tersimpan di browser setelah halaman tampil. */
export function StoreHydrator() {
  const lang = useLanguageStore((state) => state.lang);

  useEffect(() => {
    void useLanguageStore.persist.rehydrate();
    void Promise.resolve(useBookingStore.persist.rehydrate()).then(() =>
      useBookingStore.getState().markReady(),
    );
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return null;
}
