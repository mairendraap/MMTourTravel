"use client";

import { useHasGear } from "@/hooks/use-content";
import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { GearShelf } from "./gear-shelf";

const text = {
  title: loc("Sekalian sewa alat?", "Need any gear?"),
  intro: loc(
    "Boleh dilewati. Alat yang dipilih masuk ke pesanan yang sama.",
    "Feel free to skip this. Anything you add joins the same booking.",
  ),
};

export function AddGearSection() {
  const { t } = useLang();
  if (!useHasGear()) return null;

  return (
    <section className="px-gutter bg-leaf pt-[clamp(48px,6vw,88px)] pb-[clamp(48px,5vw,72px)]">
      <h2 className="-ml-[.04em] text-[min(9.6vw,104px)]/[.95] font-extrabold tracking-[-.055em] text-forest">
        {t(text.title)}
      </h2>
      <p className="mt-3.5 mb-7 max-w-[34em] text-moss">{t(text.intro)}</p>
      <div className="max-sm:-mx-(--gutter) max-sm:overflow-x-auto max-sm:px-(--gutter) max-sm:pb-3.5">
        <GearShelf />
      </div>
    </section>
  );
}
