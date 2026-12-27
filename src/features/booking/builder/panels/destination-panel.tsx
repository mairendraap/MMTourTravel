"use client";

import { PosterArt } from "@/features/booking/shared/poster-art";
import { useContent } from "@/hooks/use-content";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { useBookingStore } from "@/stores/booking-store";
import type { PackageId } from "@/types";
import { Panel } from "./panel";

export function DestinationPanel() {
  const { t } = useLang();
  const { packages } = useContent();
  const packageId = useBookingStore((state) => state.packageId);
  const setPackage = useBookingStore((state) => state.setPackage);
  const setOpenSlot = useBookingStore((state) => state.setOpenSlot);

  const choose = (id: PackageId) => {
    setPackage(id);
    setOpenSlot("when");
  };

  return (
    <Panel>
      <div className={cn("grid w-full grid-cols-2 gap-3 md:w-[min(920px,calc(100vw-2*var(--gutter)-40px))] md:gap-3.5", packages.length > 4 ? "md:grid-cols-3" : "md:grid-cols-4")}>
        {packages.map((tour) => {
          const selected = tour.id === packageId;
          return (
            <button
              key={tour.id}
              type="button"
              onClick={() => choose(tour.id)}
              aria-pressed={selected}
              className={cn(
                "group flex flex-col rounded-xl text-left font-sans transition-shadow",
                selected && "ring-3 ring-ocean",
              )}
            >
              <span
                className="relative isolate block aspect-3/2 w-full overflow-hidden rounded-xl md:aspect-auto md:h-42.5"
                style={{ backgroundColor: tour.colors.background }}
              >
                <PosterArt
                  tour={tour}
                  decorative
                  sizes="260px"
                  imageClassName={{
                    single:
                      "-top-[34%] left-0 h-auto w-full transition-transform duration-500 group-hover:scale-106",
                    layered: "top-[2%] -left-[42%] h-auto w-[170%] -rotate-8",
                  }}
                />
              </span>
              <span className="flex flex-col px-2.5 py-3 text-sm/[1.45] text-slate">
                <strong className="mb-1 min-h-[2.3em] font-display text-base/[1.15] font-extrabold tracking-[-.03em] text-ocean sm:text-lg/[1.15]">
                  {t(tour.name)}
                </strong>
                <span>{t(tour.duration)}</span>
                <span className="font-semibold text-ink">{formatRupiah(tour.pricePerPerson)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}
