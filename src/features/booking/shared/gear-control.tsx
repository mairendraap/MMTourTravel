"use client";

import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { getGear } from "@/content/gear";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { loc } from "@/lib/localized";
import { useBookingStore } from "@/stores/booking-store";
import type { GearId } from "@/types";

const text = {
  rent: loc("Sewa Sekarang", "Rent Now"),
  add: loc("Tambah", "Add"),
};

interface Props {
  id: GearId;
  variant: "card" | "shelf";
  className?: string;
}

/** Tombol sewa yang berubah jadi penghitung setelah alatnya dipilih. */
export function GearControl({ id, variant, className }: Props) {
  const { t } = useLang();
  const quantity = useBookingStore((state) => state.cart[id] ?? 0);
  const changeGear = useBookingStore((state) => state.changeGear);
  const name = t(getGear(id).name);

  if (quantity > 0)
    return (
      <QuantityStepper
        variant={variant}
        value={quantity}
        label={name}
        onChange={(by) => changeGear(id, by)}
        className={className}
      />
    );

  return (
    <button
      type="button"
      onClick={() => changeGear(id, 1)}
      aria-label={`${t(variant === "card" ? text.rent : text.add)}: ${name}`}
      className={cn(
        "rounded-full bg-forest px-4.5 font-bold whitespace-nowrap text-white transition-colors hover:bg-ink",
        variant === "card" ? "min-h-12" : "min-h-11 text-[15px]",
        className,
      )}
    >
      {t(variant === "card" ? text.rent : text.add)}
    </button>
  );
}
