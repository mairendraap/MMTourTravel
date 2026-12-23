"use client";

import Image from "next/image";
import { gearArt } from "@/content/gear";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import type { GearItem, GearKind } from "@/types";
import { GearPriceBar } from "./gear-price-bar";

interface CardLayout {
  card: string;
  image: string;
  wide?: boolean;
  title?: string;
}

/** Warna kartu dan letak gambar. Tiap jenis alat punya bentuk sendiri. */
const cardLayout: Record<GearKind, CardLayout> = {
  tent: {
    wide: true,
    card: "bg-ocean text-white",
    image: "right-[1%] bottom-15 w-[92%] md:bottom-14 md:w-[62%]",
  },
  backpack: {
    card: "bg-sunrise",
    image: "bottom-30 left-[14%] w-[80%] sm:max-md:right-[5%] sm:max-md:left-auto sm:max-md:w-[50%] md:bottom-21",
  },
  jacket: {
    card: "bg-sky",
    image: "bottom-30 left-[27%] w-[66%] sm:max-md:right-[4%] sm:max-md:left-auto sm:max-md:w-[54%] md:bottom-16",
  },
  "trekking-pole": {
    card: "bg-leaf",
    title: "max-w-[4em]",
    image: "right-0 bottom-29.5 w-[58%] sm:max-md:w-[46%] md:bottom-19",
  },
  stove: {
    card: "bg-forest text-white",
    image: "right-[4%] bottom-33 w-[60%] sm:max-md:w-[50%] md:bottom-28",
  },
  "sleeping-bag": {
    wide: true,
    card: "bg-sunrise",
    image: "-right-[3%] bottom-11 w-[92%] md:bottom-10 md:w-[66%]",
  },
  headlamp: {
    wide: true,
    card: "bg-ink text-white",
    image: "bottom-23 left-0 w-full",
  },
  "gas-mask": {
    card: "bg-cream",
    image:
      "bottom-24.5 left-0 w-full mask-[linear-gradient(#000_78%,transparent)] sm:max-md:right-0 sm:max-md:left-auto sm:max-md:w-[68%] md:-left-[7%] md:w-[114%] lg:bottom-9",
  },
};

/** Alat baru di katalog yang namanya belum cocok dengan gambar mana pun. */
const plainLayout: CardLayout = { card: "bg-mint", image: "" };

export function GearCard({ item }: { item: GearItem }) {
  const { t } = useLang();
  const { card, image, wide, title } = item.kind ? cardLayout[item.kind] : plainLayout;
  // Foto dari admin menggantikan gambar bawaan.
  const art = item.photo ? undefined : item.kind && gearArt[item.kind];
  // Nama buatan admin bisa panjang, jadi hurufnya dikecilkan dan boleh turun baris.
  const long = t(item.name).length > 14;

  return (
    <article
      className={cn(
        "group relative isolate flex flex-col overflow-hidden rounded-2xl p-4 md:min-h-0 md:p-5",
        wide ? "col-span-2 min-h-100" : "min-h-92.5",
        card,
      )}
    >
      <h3
        className={cn(
          "font-extrabold tracking-[-.045em]",
          "wrap-anywhere",
          wide && !long
            ? "text-[12vw]/[.96] whitespace-nowrap sm:text-[6.4vw]/[.96] md:text-[clamp(48px,6.2vw,98px)]/[.96]"
            : wide
              ? "text-[8vw]/[.98] text-balance sm:text-[5vw]/[.98] md:text-[clamp(36px,4vw,62px)]/[.98]"
              : "max-w-[6em] text-[min(6.4vw,26px)]/[.96] md:text-[clamp(27px,2.9vw,42px)]/[.96]",
          title,
        )}
      >
        {t(item.name)}
      </h3>
      <p className="mt-2 text-sm/[1.4] md:text-[15px]">{t(item.category)}</p>
      {item.photo && (
        <div className="relative my-4 min-h-40 flex-1 overflow-hidden rounded-xl">
          <Image
            src={item.photo}
            alt={t(item.name)}
            fill
            sizes={wide ? "(max-width: 860px) 92vw, 640px" : "(max-width: 860px) 50vw, 380px"}
            className="object-cover transition-transform duration-450 ease-glide group-hover:scale-104"
          />
        </div>
      )}
      {art && (
        <Image
          src={art.image}
          alt={t(art.alt)}
          sizes={wide ? "(max-width: 860px) 92vw, 640px" : "(max-width: 860px) 50vw, 380px"}
          className={cn(
            "absolute z-1 h-auto max-w-none transition-[translate,scale,rotate] duration-450 ease-spring group-hover:-translate-y-2 group-hover:scale-104 group-hover:-rotate-[1.5deg]",
            image,
          )}
        />
      )}
      <GearPriceBar gear={item} wide={wide} />
    </article>
  );
}
