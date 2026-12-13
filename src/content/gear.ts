import backpack from "@/assets/images/gear/backpack.webp";
import gasMask from "@/assets/images/gear/gas-mask.webp";
import headlamp from "@/assets/images/gear/headlamp.webp";
import jacket from "@/assets/images/gear/jacket.webp";
import sleepingBag from "@/assets/images/gear/sleeping-bag.webp";
import stove from "@/assets/images/gear/stove.webp";
import tent from "@/assets/images/gear/tent.webp";
import trekkingPole from "@/assets/images/gear/trekking-pole.webp";
import { loc } from "@/lib/localized";
import type { GearBundle, GearId, GearItem } from "@/types";

/** TODO: harga dan stok masih contoh, tunggu data asli dari klien. */
export const gearItems: GearItem[] = [
  {
    id: "tent",
    name: loc("Tenda 4P", "4-person tent"),
    category: loc("Untuk empat orang", "Sleeps four"),
    pricePerDay: 45_000,
    stock: 5,
    image: tent,
    alt: loc("Tenda kubah oranye", "Orange dome tent"),
  },
  {
    id: "sleeping-bag",
    name: loc("Sleeping Bag", "Sleeping bag"),
    category: loc("Perlengkapan tidur", "Sleeping gear"),
    pricePerDay: 10_000,
    stock: 12,
    image: sleepingBag,
    alt: loc("Sleeping bag biru", "Blue sleeping bag"),
  },
  {
    id: "backpack",
    name: loc("Carrier 60L", "60L pack"),
    category: loc("Tas gunung", "Backpack"),
    pricePerDay: 35_000,
    stock: 6,
    image: backpack,
    alt: loc("Tas gunung hijau", "Green hiking backpack"),
  },
  {
    id: "jacket",
    name: loc("Jaket Gunung", "Mountain jacket"),
    category: loc("Pakaian", "Clothing"),
    pricePerDay: 20_000,
    stock: 9,
    image: jacket,
    alt: loc("Jaket gunung oranye", "Orange mountain jacket"),
  },
  {
    id: "headlamp",
    name: loc("Headlamp", "Headlamp"),
    category: loc("Penerangan", "Lighting"),
    pricePerDay: 10_000,
    stock: 14,
    image: headlamp,
    alt: loc("Headlamp dengan tali oranye", "Headlamp with an orange strap"),
  },
  {
    id: "trekking-pole",
    name: loc("Trekking Pole", "Trekking poles"),
    category: loc("Sepasang", "One pair"),
    pricePerDay: 15_000,
    stock: 8,
    image: trekkingPole,
    alt: loc("Sepasang trekking pole", "A pair of trekking poles"),
  },
  {
    id: "gas-mask",
    name: loc("Masker Gas", "Gas mask"),
    category: loc("Keselamatan", "Safety"),
    pricePerDay: 25_000,
    stock: 20,
    image: gasMask,
    alt: loc(
      "Orang memakai masker gas setengah wajah",
      "A person wearing a half-face gas mask",
    ),
  },
  {
    id: "stove",
    name: loc("Kompor + Nesting", "Stove + cookset"),
    category: loc("Alat masak", "Cooking"),
    pricePerDay: 20_000,
    stock: 4,
    image: stove,
    alt: loc("Kompor gunung, ketel, dan cangkir", "Camping stove, kettle and cup"),
  },
];

export const gearBundles: GearBundle[] = [
  {
    id: "ijen-kit",
    name: loc("Paket Ijen Semalam", "One Night on Ijen"),
    description: loc(
      "Masker gas, headlamp, jaket gunung, dan trekking pole untuk satu orang.",
      "Gas mask, headlamp, mountain jacket and trekking poles for one person.",
    ),
    pricePerDay: 60_000,
    saving: 10_000,
    stock: 8,
    cover: gasMask,
  },
  {
    id: "camping-kit",
    name: loc("Paket Kemah Berempat", "Camping for Four"),
    description: loc(
      "Tenda 4P, empat sleeping bag, serta kompor dan nesting.",
      "4-person tent, four sleeping bags, plus stove and cookset.",
    ),
    pricePerDay: 90_000,
    saving: 15_000,
    stock: 3,
    cover: tent,
  },
];

const allGear = [...gearItems, ...gearBundles];

export const isGearId = (id: string): id is GearId =>
  allGear.some((gear) => gear.id === id);

export const getGear = (id: GearId) => {
  const gear = allGear.find((entry) => entry.id === id);
  if (!gear) throw new Error(`Alat tidak dikenal: ${id}`);
  return gear;
};

export const getGearImage = (id: GearId) => {
  const gear = getGear(id);
  return "cover" in gear ? gear.cover : gear.image;
};
