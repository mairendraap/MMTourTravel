import backpack from "@/assets/images/gear/backpack.webp";
import gasMask from "@/assets/images/gear/gas-mask.webp";
import headlamp from "@/assets/images/gear/headlamp.webp";
import jacket from "@/assets/images/gear/jacket.webp";
import sleepingBag from "@/assets/images/gear/sleeping-bag.webp";
import stove from "@/assets/images/gear/stove.webp";
import tent from "@/assets/images/gear/tent.webp";
import trekkingPole from "@/assets/images/gear/trekking-pole.webp";
import type { StaticImageData } from "next/image";
import { loc } from "@/lib/localized";
import type { CatalogGear, GearBundle, GearItem, GearKind, Localized } from "@/types";

/** Gambar tiap jenis alat. Alat dari katalog backend dicocokkan ke sini lewat namanya. */
export const gearArt: Record<GearKind, { image: StaticImageData; alt: Localized }> = {
  tent: { image: tent, alt: loc("Tenda kubah oranye", "Orange dome tent") },
  "sleeping-bag": { image: sleepingBag, alt: loc("Sleeping bag biru", "Blue sleeping bag") },
  backpack: { image: backpack, alt: loc("Tas gunung hijau", "Green hiking backpack") },
  jacket: { image: jacket, alt: loc("Jaket gunung oranye", "Orange mountain jacket") },
  headlamp: { image: headlamp, alt: loc("Headlamp dengan tali oranye", "Headlamp with an orange strap") },
  "trekking-pole": { image: trekkingPole, alt: loc("Sepasang trekking pole", "A pair of trekking poles") },
  "gas-mask": {
    image: gasMask,
    alt: loc("Orang memakai masker gas setengah wajah", "A person wearing a half-face gas mask"),
  },
  stove: { image: stove, alt: loc("Kompor gunung, ketel, dan cangkir", "Camping stove, kettle and cup") },
};

/** Urutan jenis alat di halaman. Yang pertama dicocokkan lebih dulu. */
const kindPatterns: [GearKind, RegExp][] = [
  ["gas-mask", /masker|respirator|gas ?mask/],
  ["sleeping-bag", /sleeping ?bag|kantong tidur|\bsb\b/],
  ["trekking-pole", /trekking|tongkat|\bpole/],
  ["headlamp", /head ?lamp|senter|lampu kepala/],
  ["stove", /kompor|nesting|stove|cook|alat masak/],
  ["jacket", /jaket|jacket|windbreaker|parka/],
  ["backpack", /carrier|ransel|back ?pack|daypack|\btas\b/],
  ["tent", /tenda|\btent|dome/],
];

export const gearKindFor = (name: string): GearKind | undefined =>
  kindPatterns.find(([, pattern]) => pattern.test(name.toLowerCase()))?.[0];

/** Data katalog dari server menjadi alat yang siap ditampilkan. Nama dan kategori sama di dua bahasa. */
export const toGearItem = (gear: CatalogGear): GearItem => ({
  id: gear.id,
  name: loc(gear.name, gear.name),
  category: loc(gear.category, gear.category),
  pricePerDay: gear.pricePerDay,
  stock: gear.stock,
  photo: gear.photo,
  kind: gearKindFor(gear.name),
});

/** Paket alat bawaan. Nama, harga, stok, dan isinya bisa diganti admin dari landing. */
export const defaultBundles: GearBundle[] = [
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
