"use client";

import type { ReactNode } from "react";
import { toGearItem } from "@/content/gear";
import { useCatalogStore } from "@/stores/catalog-store";
import type { CatalogGear } from "@/types";

/**
 * Memasang katalog dari server ke store sebelum isi halaman dirender,
 * supaya kartu alat, keranjang, dan hitungan harga langsung memakai data backend.
 */
export function CatalogProvider({ catalog, children }: { catalog: CatalogGear[]; children: ReactNode }) {
  if (useCatalogStore.getState().source !== catalog) {
    useCatalogStore.setState({ source: catalog, items: catalog.map(toGearItem) });
  }
  return children;
}
