"use client";

import { createContext, useMemo, type ReactNode } from "react";
import type { ContentSource } from "@/lib/content/fields";
import { buildContent, setContent, type SiteContent } from "@/lib/content/site-content";

export const ContentContext = createContext<SiteContent | null>(null);

/**
 * Memasang isi landing dari server sebelum halaman dirender: alat, paket, tempat, tanya jawab, dan kontak.
 * Komponen membacanya lewat `useContent()`, fungsi biasa lewat `getContent()`.
 */
export function ContentProvider({ catalog, rows, children }: ContentSource & { children: ReactNode }) {
  const content = useMemo(() => buildContent({ catalog, rows }), [catalog, rows]);
  setContent(content);
  return <ContentContext value={content}>{children}</ContentContext>;
}
