"use client";

import Image, { type StaticImageData } from "next/image";
import { getGearImage } from "@/content/gear";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";
import type { GearBundle, GearBundleId } from "@/types";
import { GearPriceBar } from "./gear-price-bar";

const text = {
  save: loc("Hemat", "Save"),
  perDay: loc("/ hari", "a day"),
};

/** Susunan gambar isi paket, urutan pertama paling belakang. */
const bundleLayout: Record<
  GearBundleId,
  { card: string; pieces: { image: StaticImageData; className: string }[] }
> = {
  "ijen-kit": {
    card: "bg-forest text-white",
    pieces: [
      { image: getGearImage("jacket"), className: "bottom-[7%] left-0 w-[56%] -rotate-7" },
      { image: getGearImage("trekking-pole"), className: "-right-[2%] bottom-[2%] w-[46%] rotate-9" },
      { image: getGearImage("gas-mask"), className: "bottom-0 left-[28%] w-[76%]" },
      { image: getGearImage("headlamp"), className: "bottom-[3%] -left-[6%] w-[54%] -rotate-10" },
    ],
  },
  "camping-kit": {
    card: "bg-leaf",
    pieces: [
      { image: getGearImage("tent"), className: "bottom-[21%] left-[4%] w-[96%]" },
      { image: getGearImage("sleeping-bag"), className: "bottom-[10%] -left-[4%] w-[42%]" },
      { image: getGearImage("sleeping-bag"), className: "bottom-[5%] left-[10%] w-[42%] rotate-4" },
      { image: getGearImage("sleeping-bag"), className: "bottom-[1%] left-[24%] w-[42%] rotate-8" },
      { image: getGearImage("sleeping-bag"), className: "-bottom-[3%] left-[38%] w-[42%] rotate-12" },
      { image: getGearImage("stove"), className: "-right-[2%] bottom-[1%] w-[30%]" },
    ],
  },
};

export function BundleCard({ bundle }: { bundle: GearBundle }) {
  const { t } = useLang();
  const { card, pieces } = bundleLayout[bundle.id];

  return (
    <article
      className={cn(
        "relative isolate col-span-2 flex min-h-155 flex-col overflow-hidden rounded-2xl p-5 sm:min-h-107.5 md:min-h-0",
        card,
      )}
    >
      <div className="z-2 sm:max-w-[38%]">
        <h3 className="mb-3.5 text-[34px]/[.98] font-extrabold tracking-[-.045em] sm:text-[clamp(24px,3.3vw,52px)]/[.98]">
          {t(bundle.name)}
        </h3>
        <p className="mb-2.5 leading-normal">{t(bundle.description)}</p>
        <p className="mb-2.5 leading-normal font-semibold">
          {t(text.save)} {formatRupiah(bundle.saving)} {t(text.perDay)}
        </p>
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-x-3 top-55 bottom-20 sm:top-2 sm:bottom-18 sm:left-auto sm:w-[56%] md:w-[58%]"
      >
        {pieces.map(({ image, className }, index) => (
          <Image
            key={index}
            src={image}
            alt=""
            sizes="(max-width: 600px) 80vw, 360px"
            className={cn("absolute z-1 h-auto max-w-none", className)}
          />
        ))}
      </div>
      <GearPriceBar gear={bundle} wide />
    </article>
  );
}
