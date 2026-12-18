import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Lang } from "@/types";

interface LanguageState {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      lang: "id",
      setLang: (lang) => set({ lang }),
    }),
    // Dimuat oleh <StoreHydrator> supaya HTML server dan browser cocok.
    { name: "mmt-lang", skipHydration: true },
  ),
);
