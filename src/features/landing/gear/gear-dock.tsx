"use client";

import { ButtonLink } from "@/components/ui/button";
import { getGear } from "@/content/gear";
import { useLang } from "@/hooks/use-lang";
import { formatDays, formatItems, formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";
import { useBookingStore } from "@/stores/booking-store";
import type { GearId } from "@/types";
import { GearThumb } from "./gear-thumb";

const text = { next: loc("Lanjut pesan", "Continue") };

/** Ringkasan alat yang dipilih, menempel di bawah selama bagian sewa terlihat. */
export function GearDock() {
  const { lang, t } = useLang();
  const { cart, days, setMode, setOpenSlot } = useBookingStore();
  const ids = Object.keys(cart) as GearId[];
  if (ids.length === 0) return null;

  const count = ids.reduce((sum, id) => sum + (cart[id] ?? 0), 0);
  const perDay = ids.reduce((sum, id) => sum + getGear(id).pricePerDay * (cart[id] ?? 0), 0);

  const continueBooking = () => {
    setMode("gear");
    setOpenSlot("when");
  };

  return (
    <div className="sticky bottom-21 z-5 animate-swap-in mt-4 flex items-center gap-3 rounded-2xl bg-ink px-3.5 py-3 text-white md:bottom-5 md:gap-5">
      <div aria-hidden="true" className="flex max-md:hidden">
        {ids.map((id) => (
          <span
            key={id}
            className="-mr-2.5 grid size-14 animate-pop place-items-center overflow-hidden rounded-full border-3 border-ink bg-cream last:mr-0"
          >
            <GearThumb
              id={id}
              name={t(getGear(id).name)}
              sizes="42px"
              className="size-10.5 object-contain"
              fallbackClassName="size-10.5 text-xl"
            />
          </span>
        ))}
      </div>
      <div className="mr-auto">
        <strong className="font-display text-[22px] font-extrabold tracking-[-.02em] whitespace-nowrap">
          {formatRupiah(perDay * days)}
        </strong>
        <p className="text-[15px]/[1.4]">
          {formatItems(count, lang)}, {formatDays(days, lang)}
        </p>
      </div>
      <ButtonLink href="/pesan" onClick={continueBooking} className="px-5 whitespace-nowrap md:px-7">
        {t(text.next)}
      </ButtonLink>
    </div>
  );
}
