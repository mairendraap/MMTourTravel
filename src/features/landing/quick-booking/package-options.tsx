"use client";

import type { CSSProperties } from "react";
import { PosterArt, posterFocus, posterWordColor } from "@/features/booking/shared/poster-art";
import { useContent } from "@/hooks/use-content";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { useBookingStore } from "@/stores/booking-store";
import type { TourPackage } from "@/types";

/** Poster paket. Di layar lebar, poster yang dipilih melebar dinamis. Lebih dari enam paket disusun jadi kotak-kotak. */
export function PackageOptions() {
  const { packages } = useContent();
  const packageId = useBookingStore((state) => state.packageId);
  const setPackage = useBookingStore((state) => state.setPackage);
  const grid = packages.length > 6;

  return (
    <div className={cn("grid grid-cols-2 gap-2.5 md:gap-3", grid ? "lg:grid-cols-3" : "lg:flex lg:h-105")}>
      {packages.map((tour) => (
        <PosterOption
          key={tour.id}
          tour={tour}
          grid={grid}
          selected={tour.id === packageId}
          onSelect={() => setPackage(tour.id)}
        />
      ))}
    </div>
  );
}

interface OptionProps {
  tour: TourPackage;
  /** Kartu pendek di susunan kotak-kotak */
  grid: boolean;
  selected: boolean;
  onSelect: () => void;
}

function PosterOption({ tour, grid, selected, onSelect }: OptionProps) {
  const { t } = useLang();

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "group relative isolate flex h-[min(44vw,185px)] min-w-0 flex-col justify-end overflow-hidden rounded-2xl text-left font-sans transition-[flex-grow] duration-700 ease-glide lg:h-full lg:min-h-65 lg:flex-[1_1_0]",
        selected && "lg:flex-[2.15_1_0]",
      )}
      style={{ backgroundColor: tour.colors.background, color: posterWordColor(tour) } as CSSProperties}
    >
      {/* Lebar gambar tetap di layar lebar, jadi tidak ikut tertarik saat poster melebar. */}
      <span
        className="@container absolute inset-y-0 left-0 w-full transition-[left,translate,scale] duration-700 ease-glide group-hover:scale-103 lg:left-(--at) lg:w-65 lg:-translate-x-(--focus) xl:w-85"
        style={
          { "--at": "50%", "--focus": `${(selected ? 0.5 : posterFocus(tour.id)) * 100}%` } as CSSProperties
        }
      >
        <PosterArt
          tour={tour}
          decorative
          sizes="(max-width: 1180px) 50vw, 340px"
          imageClassName={{
            single: "inset-0 size-full object-cover object-[50%_30%] lg:object-bottom",
            layered: cn("top-[26%] -left-[32%] w-[150%] -rotate-8", grid && "lg:-top-[8%]"),
          }}
          word={{
            className: cn(
              "transition-[opacity,translate] duration-700",
              selected ? "lg:delay-150" : "lg:translate-y-[40%] lg:opacity-0 lg:duration-250",
            ),
          }}
        />
      </span>

      <span
        aria-hidden="true"
        className={cn(
          "absolute top-2 right-2 z-4 grid size-6 place-items-center rounded-full bg-ocean text-white transition-[scale,opacity] duration-400 ease-spring lg:top-2.5 lg:right-2.5 lg:size-8",
          !selected && "scale-0 opacity-0",
        )}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 lg:size-4">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>

      <span className="relative z-3 m-1 flex flex-col gap-0.5 rounded-lg bg-white p-2 text-ink md:m-1.5 md:gap-1 md:rounded-[10px] md:p-3">
        <span className="font-display text-xs/[1.15] font-extrabold tracking-[-.03em] text-balance text-ocean sm:text-sm/[1.15] lg:min-h-[2.3em] lg:text-base/[1.15] xl:text-lg/[1.15]">
          {t(tour.name)}
        </span>
        <span
          className={cn(
            "text-[11px]/[1.25] text-slate transition-[max-height,opacity] duration-500 lg:overflow-hidden lg:text-sm/[1.35] lg:whitespace-nowrap",
            selected ? "lg:max-h-5 lg:delay-200" : "lg:max-h-0 lg:opacity-0 lg:duration-200",
          )}
        >
          {t(tour.duration)}
        </span>
        <span className="text-xs font-bold lg:text-[15px] lg:font-semibold">{formatRupiah(tour.pricePerPerson)}</span>
      </span>

      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 z-5 rounded-2xl inset-ring-3 inset-ring-ocean transition-opacity duration-300",
          !selected && "opacity-0",
        )}
      />
    </button>
  );
}
