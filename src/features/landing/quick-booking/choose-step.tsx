"use client";

import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { getGear } from "@/lib/gear";
import { ModeSwitch } from "@/features/booking/shared/mode-switch";
import { useLang } from "@/hooks/use-lang";
import { formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";
import { useBookingStore } from "@/stores/booking-store";
import type { GearId } from "@/types";
import { PackageOptions } from "./package-options";
import { StepTitle } from "./step-title";

const text = {
  title: loc("Mau pesan apa?", "What would you like?"),
  emptyCart: loc("Belum ada alat yang dipilih.", "No gear selected yet."),
  pickGear: loc("Pilih dari daftar alat", "Choose from the gear list"),
  perDay: loc("/ hari", "/ day"),
};

export function ChooseStep() {
  const { t } = useLang();
  const mode = useBookingStore((state) => state.mode);

  return (
    <>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 md:mb-5 md:gap-x-6 md:gap-y-3">
        <StepTitle>{t(text.title)}</StepTitle>
        <ModeSwitch className="bg-mist" />
      </div>
      <div key={mode} className="animate-swap-in">
        {mode === "tour" ? <PackageOptions /> : <CartList />}
      </div>
    </>
  );
}

function CartList() {
  const { t } = useLang();
  const cart = useBookingStore((state) => state.cart);
  const changeGear = useBookingStore((state) => state.changeGear);
  const ids = Object.keys(cart) as GearId[];

  return (
    <>
      <ul>
        {ids.map((id) => {
          const gear = getGear(id);
          return (
            <li key={id} className="flex items-center justify-between gap-4 border-b border-line py-3">
              <span className="text-slate">
                <strong className="block font-display text-lg font-bold text-ink">{t(gear.name)}</strong>
                {formatRupiah(gear.pricePerDay)} {t(text.perDay)}
              </span>
              <QuantityStepper
                variant="soft"
                value={cart[id]}
                label={t(gear.name)}
                onChange={(by) => changeGear(id, by)}
              />
            </li>
          );
        })}
      </ul>
      <p className="mt-5 text-slate">
        {ids.length === 0 && `${t(text.emptyCart)} `}
        <a href="#sewa" className="link font-semibold text-ocean">
          {t(text.pickGear)}
        </a>
      </p>
    </>
  );
}
