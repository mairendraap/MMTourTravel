"use client";

import { useRef, useState, type CSSProperties } from "react";
import { EditButton } from "@/features/admin/edit-button";
import { useEditing } from "@/stores/admin-store";
import { useContent } from "@/hooks/use-content";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { loc } from "@/lib/localized";
import type { PackageId } from "@/types";
import { PackagePoster } from "./package-poster";

const text = {
  hint: loc(
    "Pilih posternya untuk melihat jadwal jam per jam.",
    "Pick a poster to see the hour-by-hour plan.",
  ),
  sample: loc(
    "Harga dan jadwal di bawah masih contoh.",
    "Prices and schedules below are samples.",
  ),
};

const ways = {
  id: ["Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan"],
  en: ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"],
};

/** Paling banyak tiga poster tertutup di samping yang terbuka. Sisanya digeser, dan poster berikutnya mengintip sedikit. */
const MAX_CLOSED = 3;
const PEEK = 0.45;

export function PackageSection() {
  const { lang, t } = useLang();
  const content = useContent();
  const editing = useEditing();
  const { packagesEdited } = content;
  const packages = editing ? content.all.package : content.packages;
  const rowRef = useRef<HTMLDivElement>(null);
  const [chosen, setChosen] = useState<PackageId>(packages[0].id);
  // Paket yang sedang terbuka bisa saja baru dihapus admin.
  const openId = packages.some((tour) => tour.id === chosen) ? chosen : packages[0].id;
  const scrolls = packages.length > MAX_CLOSED + 1;
  const closed = scrolls ? MAX_CLOSED + PEEK : packages.length - 1;

  const open = (id: PackageId, index: number) => {
    setChosen(id);
    if (!scrolls) return;
    // Lebar poster berubah pelan, jadi posisinya dihitung dari lebar poster tertutup.
    const row = rowRef.current;
    const strip = row?.querySelector<HTMLElement>("[data-closed]")?.offsetWidth ?? 0;
    row?.scrollTo({ left: Math.max(0, index - closed) * (strip + 10), behavior: "smooth" });
  };

  const count = content.packages.length;
  const title = lang === "id" ? `${ways.id[count - 1]} cara melihat Banyuwangi` : `${ways.en[count - 1]} ${count === 1 ? "way" : "ways"} to see Banyuwangi`;

  return (
    <section id="paket" className="px-gutter py-[clamp(64px,8vw,120px)]">
      <h2 className="-ml-[.04em] text-[min(10.6vw,84px)]/[.98] font-extrabold tracking-[-.055em] text-ocean lg:text-[min(6.35vw,95px)]/[.98]">
        {title}
      </h2>
      <p className="mt-[clamp(16px,2vw,28px)] mb-[clamp(24px,3vw,44px)] max-w-[34em] text-slate">
        <span className="max-lg:hidden">{t(text.hint)} </span>
        {!packagesEdited && t(text.sample)}
      </p>
      {editing && (
        <EditButton target={{ section: "package" }} className="-mt-3 mb-7">
          Tambah paket
        </EditButton>
      )}

      {/* Layar lebar: poster akordeon. Layar kecil: kartu yang digeser ke samping. */}
      <div className="@container -mx-(--gutter) lg:mx-0">
        <div
          ref={rowRef}
          style={{ "--closed": closed } as CSSProperties}
          className={cn(
            "flex snap-x snap-mandatory scroll-px-(--gutter) gap-2.5 overflow-x-auto px-(--gutter) pb-3.5 [--poster-h:680px] [--poster-w:calc(var(--poster-h)*.64)] [--strip:100px] [scrollbar-color:var(--color-ocean)_transparent] [scrollbar-width:thin] lg:snap-none lg:scroll-px-0 lg:px-0 xl:[--poster-h:clamp(610px,48vw,700px)] xl:[--poster-w:calc(var(--poster-h)*.765)] xl:[--strip:120px]",
            scrolls ? "lg:h-[calc(var(--poster-h)+20px)]" : "lg:h-(--poster-h) lg:overflow-visible lg:pb-0",
          )}
        >
          {packages.map((tour, index) => (
            <PackagePoster
              key={tour.id}
              tour={tour}
              open={tour.id === openId}
              onOpen={() => open(tour.id, index)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
