import type { StaticImageData } from "next/image";
import { gearArt } from "@/content/gear";
import { getContent } from "@/lib/content/site-content";
import type { GearBundle, GearId, GearItem, GearKind } from "@/types";

const findGear = (id: string): GearItem | GearBundle | undefined => {
  const { all, gear } = getContent();
  return all.bundle.find((bundle) => bundle.id === id) ?? gear.find((item) => item.id === id);
};

export const isGearId = (id: string): id is GearId => findGear(id) !== undefined;

export const getGear = (id: GearId) => {
  const gear = findGear(id);
  if (!gear) throw new Error(`Alat tidak dikenal: ${id}`);
  return gear;
};

/** Gambar alat atau paket: foto dari admin, atau gambar bawaan. Kosong untuk alat yang belum punya gambar. */
export const getGearImage = (id: GearId): StaticImageData | string | undefined => {
  const gear = findGear(id);
  if (!gear) return undefined;
  if ("cover" in gear) return gear.cover || undefined;
  return gear.photo || (gear.kind && gearArt[gear.kind].image);
};

/** Jenis alat, untuk mencocokkan dengan alat yang termasuk paket tour. */
export const getGearKind = (id: GearId): GearKind | undefined => {
  const gear = findGear(id);
  return gear && "kind" in gear ? gear.kind : undefined;
};
