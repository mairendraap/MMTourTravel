"use client";

import Image from "next/image";
import { gearBundles, gearItems } from "@/content/gear";
import { GearControl } from "@/features/booking/shared/gear-control";
import { useLang } from "@/hooks/use-lang";
import { isIncludedInPackage } from "@/lib/booking";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";
import { useBookingStore } from "@/stores/booking-store";

const text = {
  perDay: loc("/ hari", "/ day"),
  included: loc("Sudah termasuk paket", "Included in the tour"),
};

/** Rak alat sewa. `compact` untuk di dalam panel. */
export function GearShelf({ compact }: { compact?: boolean }) {
  const { t } = useLang();
  const { cart, mode, packageId } = useBookingStore();
  const bundlesInCart = gearBundles.filter((bundle) => cart[bundle.id]);

  return (
    <>
      <ul
        className={cn(
          "grid",
          compact
            ? "max-w-250 grid-cols-2 gap-y-5 sm:grid-cols-4 min-[1001px]:grid-cols-[repeat(8,minmax(104px,1fr))]"
            : "grid-cols-[repeat(8,148px)] sm:grid-cols-4 sm:gap-y-8 lg:grid-cols-8",
        )}
      >
        {gearItems.map((item) => (
          <li key={item.id} className={cn("group flex flex-col items-start", compact ? "pr-2.5" : "pr-3.5")}>
            <Image
              src={item.image}
              alt=""
              sizes="180px"
              className={cn(
                "w-full origin-bottom object-contain object-bottom px-1 transition-transform duration-350 ease-spring group-hover:scale-107",
                compact ? "h-23" : "h-42",
              )}
            />
            <div
              className={cn(
                "mb-3 border-t-5 border-forest pt-3 text-sm/[1.4] text-moss",
                compact ? "w-[calc(100%+10px)]" : "w-[calc(100%+14px)]",
              )}
            >
              <strong
                className={cn(
                  "block min-h-[2.3em] pr-2 font-display leading-[1.15] font-extrabold tracking-[-.025em] text-ink",
                  compact ? "text-[15px]" : "text-[17px]",
                )}
              >
                {t(item.name)}
              </strong>
              {formatRupiah(item.pricePerDay)} {t(text.perDay)}
            </div>
            {isIncludedInPackage({ mode, packageId }, item.id) ? (
              <span className="mt-auto min-h-11 text-sm/[1.3] font-semibold text-forest">
                {t(text.included)}
              </span>
            ) : (
              <GearControl id={item.id} variant="shelf" className="mt-auto" />
            )}
          </li>
        ))}
      </ul>

      {bundlesInCart.map((bundle) => (
        <div key={bundle.id} className="mt-5 flex max-w-115 items-center justify-between gap-4 text-sm/[1.4] text-moss">
          <span>
            <strong className="block font-display text-[17px] font-extrabold tracking-[-.025em] text-ink">
              {t(bundle.name)}
            </strong>
            {formatRupiah(bundle.pricePerDay)} {t(text.perDay)}
          </span>
          <GearControl id={bundle.id} variant="shelf" />
        </div>
      ))}
    </>
  );
}
