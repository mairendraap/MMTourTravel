import { useLanguageStore } from "@/stores/language-store";
import type { Localized } from "@/types";

/** `t(teks)` mengambil teks sesuai bahasa yang sedang dipilih. */
export const useLang = () => {
  const lang = useLanguageStore((state) => state.lang);
  return { lang, t: (text: Localized) => text[lang] };
};
