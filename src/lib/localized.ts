import type { Localized } from "@/types";

/** Pasangan teks Indonesia dan Inggris. */
export const loc = (id: string, en: string): Localized => ({ id, en });
