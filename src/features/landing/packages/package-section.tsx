"use client";

import { useState } from "react";
import { useContent } from "@/hooks/use-content";
import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import type { PackageId } from "@/types";
import { PackagePoster } from "./package-poster";

const text = {
  title: loc("Empat cara melihat Banyuwangi", "Four ways to see Banyuwangi"),
  hint: loc(
    "Pilih posternya untuk melihat jadwal jam per jam.",
    "Pick a poster to see the hour-by-hour plan.",
  ),
  sample: loc(
    "Harga dan jadwal di bawah masih contoh.",
    "Prices and schedules below are samples.",
  ),
};

export function PackageSection() {
  const { t } = useLang();
  const { packages, packagesEdited } = useContent();
  const [openId, setOpenId] = useState<PackageId>(packages[0].id);

  return (
    <section id="paket" className="px-gutter py-[clamp(64px,8vw,120px)]">
      <h2 className="-ml-[.04em] text-[min(10.6vw,84px)]/[.98] font-extrabold tracking-[-.055em] text-ocean lg:text-[min(6.35vw,95px)]/[.98]">
        {t(text.title)}
      </h2>
      <p className="mt-[clamp(16px,2vw,28px)] mb-[clamp(24px,3vw,44px)] max-w-[34em] text-slate">
        <span className="max-lg:hidden">{t(text.hint)} </span>
        {!packagesEdited && t(text.sample)}
      </p>

      {/* Layar lebar: poster akordeon. Layar kecil: kartu yang digeser ke samping. */}
      <div className="@container -mx-(--gutter) lg:mx-0">
        <div className="flex snap-x snap-mandatory scroll-px-(--gutter) gap-2.5 overflow-x-auto px-(--gutter) pb-3.5 [--poster-h:680px] [--poster-w:calc(var(--poster-h)*.64)] [--strip:100px] [scrollbar-color:var(--color-ocean)_transparent] [scrollbar-width:thin] lg:h-(--poster-h) lg:overflow-visible lg:px-0 lg:pb-0 xl:[--poster-h:clamp(610px,48vw,700px)] xl:[--poster-w:calc(var(--poster-h)*.765)] xl:[--strip:120px]">
          {packages.map((tour) => (
            <PackagePoster
              key={tour.id}
              tour={tour}
              open={tour.id === openId}
              onOpen={() => setOpenId(tour.id)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
