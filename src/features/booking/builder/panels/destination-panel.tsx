"use client";

import Image from "next/image";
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
      <div
        className={cn(
          "grid w-full grid-cols-2 gap-3 md:w-[min(920px,calc(100vw-2*var(--gutter)-40px))] md:gap-3.5",
          packages.length === 5 ? "md:grid-cols-5" : packages.length > 5 ? "md:grid-cols-3" : "md:grid-cols-4",
        )}
      >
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
                <Image
                  src={tour.images.photo}
                  alt=""
                  fill
                  sizes="(max-width: 860px) 50vw, 260px"
                  className="object-cover object-center transition-transform duration-500 group-hover:scale-106"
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
