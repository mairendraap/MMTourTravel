"use client";

import { EditButton } from "@/features/admin/edit-button";
import { GearControl } from "@/features/booking/shared/gear-control";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";
import { useEditing } from "@/stores/admin-store";
import type { GearBundle, GearItem } from "@/types";

const text = {
  perDay: loc("/ hari", "/ day"),
  available: loc("unit tersedia", "available"),
  soldOut: loc("Sedang disewa semua", "All rented out"),
};

/** Harga, stok, dan tombol sewa di dasar kartu. */
export function GearPriceBar({ gear, wide }: { gear: GearItem | GearBundle; wide?: boolean }) {
  const { t } = useLang();
  const editing = useEditing();
  const buttonWidth = wide
    ? "flex-[0_0_150px] md:flex-[0_0_190px]"
    : "flex-[1_0_100%] px-0 text-[15px] md:flex-[1_0_150px] md:px-4.5 md:text-base";

  return (
    <div className="relative z-2 -mx-2.5 mt-auto -mb-2.5 flex flex-wrap items-center justify-between gap-2.5 rounded-[10px] bg-white p-2.5 text-ink md:-mx-3 md:-mb-3 md:p-3">
      <div className="text-sm/[1.35] text-slate">
        <strong className="font-display text-lg leading-none font-extrabold tracking-[-.03em] text-ink md:text-[21px]">
          {formatRupiah(gear.pricePerDay)}
        </strong>{" "}
        {t(text.perDay)}
        <br />
        {gear.stock > 0 ? `${gear.stock} ${t(text.available)}` : t(text.soldOut)}
      </div>
      {editing ? (
        <EditButton target={{ section: "cover" in gear ? "bundle" : "gear", id: gear.id }} className={cn("min-h-12", buttonWidth)}>
          {"cover" in gear ? "Edit paket" : "Edit alat"}
        </EditButton>
      ) : (
        gear.stock > 0 && <GearControl id={gear.id} variant="card" className={buttonWidth} />
      )}
    </div>
  );
}
