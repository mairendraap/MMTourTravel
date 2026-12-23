import { create } from "zustand";
import type { ContentSection } from "@/lib/content/fields";

/** Data yang sedang dibuka di panel edit. Tanpa `id` berarti membuat yang baru. */
export type EditTarget = { section: ContentSection; id?: string } | { section: "gear"; id?: string };

interface AdminState {
  /** Perangkat ini sedang login. Hanya mengatur tampilan, server tetap memeriksa tiap permintaan. */
  admin: boolean;
  /** Tombol edit tampil. false berarti admin melihat halaman seperti pengunjung. */
  editing: boolean;
  loginOpen: boolean;
  target: EditTarget | null;
}

export const useAdminStore = create<AdminState>()(() => ({
  admin: false,
  editing: true,
  loginOpen: false,
  target: null,
}));

export const useEditing = () => useAdminStore((state) => state.admin && state.editing);

export const openEditor = (target: EditTarget) => useAdminStore.setState({ target });
