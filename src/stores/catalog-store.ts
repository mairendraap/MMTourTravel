import { create } from "zustand";
import type { CatalogGear, GearItem } from "@/types";

interface CatalogState {
  /** Data mentah dari server, untuk tahu kapan katalog berganti */
  source: CatalogGear[] | null;
  /** Alat sewa dari tab Catalog di Google Sheets */
  items: GearItem[];
}

/** Katalog alat untuk landing. Diisi CatalogProvider dari data server, tidak disimpan di browser. */
export const useCatalogStore = create<CatalogState>()(() => ({ source: null, items: [] }));
