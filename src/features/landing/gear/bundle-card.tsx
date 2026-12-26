"use client";

import Image from "next/image";
import { HiddenBadge } from "@/features/admin/hidden-badge";
import { useLang } from "@/hooks/use-lang";
import { formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";
import type { GearBundle } from "@/types";
import { GearPriceBar } from "./gear-price-bar";

const text = {
  save: loc("Hemat", "Save"),
  perDay: loc("/ hari", "a day"),
};

/** Paket alat buatan admin: keterangan di kiri, foto di kanan. */
export function BundleCard({ bundle }: { bundle: GearBundle }) {
  const { t } = useLang();

  return (
    <article className="relative col-span-2 flex min-h-120 flex-col overflow-hidden rounded-2xl bg-forest p-5 text-white md:min-h-0">
      <div className="mb-5 grid flex-1 gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div>
          <h3 className="mb-3.5 text-[34px]/[.98] font-extrabold tracking-[-.045em] wrap-anywhere sm:text-[clamp(24px,2.9vw,44px)]/[.98]">
            {t(bundle.name)}
          </h3>
          {bundle.hidden && <HiddenBadge className="mb-2.5" />}
          <p className="mb-2.5 leading-normal">{t(bundle.description)}</p>
          {bundle.saving > 0 && (
            <p className="leading-normal font-semibold">
              {t(text.save)} {formatRupiah(bundle.saving)} {t(text.perDay)}
            </p>
          )}
        </div>
        {bundle.cover && (
          <div className="relative min-h-50 overflow-hidden rounded-xl">
            <Image src={bundle.cover} alt={t(bundle.name)} fill sizes="(max-width: 600px) 90vw, 380px" className="object-cover" />
          </div>
        )}
      </div>
      <GearPriceBar gear={bundle} wide />
    </article>
  );
}
