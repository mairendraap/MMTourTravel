"use client";

import { EditButton } from "@/features/admin/edit-button";
import { ButtonLink } from "@/components/ui/button";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { useContent } from "@/hooks/use-content";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { formatDays } from "@/lib/format";
import { loc } from "@/lib/localized";
import { whatsappLink } from "@/lib/whatsapp";
import { useBookingStore } from "@/stores/booking-store";
import type { GearItem, GearKind } from "@/types";
import { useEditing } from "@/stores/admin-store";
import { BundleCard } from "./bundle-card";
import { GearCard } from "./gear-card";
import { GearDock } from "./gear-dock";

const text = {
  title: loc("Sewa alat hiking", "Rent hiking gear"),
  intro: loc(
    "Pilih alatnya, tentukan lamanya, lalu pesan.",
    "Pick your gear, set the days, then book.",
  ),
  empty: loc(
    "Daftar alat sedang diperbarui. Tanya stoknya langsung di WhatsApp.",
    "Our gear list is being updated. Ask us about stock on WhatsApp.",
  ),
  rentalTime: loc("Lama sewa", "Rental time"),
  emptyTitle: loc("Cari alat?", "Looking for gear?"),
  otherTitle: loc("Cari alat lain?", "Need something else?"),
  otherBody: loc(
    "Sebutkan barangnya, kami kabari kalau tersedia.",
    "Name the item and we will tell you if it is in stock.",
  ),
  otherAsk: loc("Tanya di WhatsApp", "Ask on WhatsApp"),
  otherMessage: loc(
    "Halo MM Tour Banyuwangi, apakah ada sewa alat ini? ",
    "Hello MM Tour Banyuwangi, do you rent this item? ",
  ),
};

/** Urutan kartu per jenis alat, supaya kartu lebar dan sempit pas di tiap baris. Alat lain di belakang. */
const kindOrder: GearKind[] = [
  "tent",
  "backpack",
  "jacket",
  "trekking-pole",
  "stove",
  "sleeping-bag",
  "headlamp",
  "gas-mask",
];

const orderOf = (item: GearItem) => {
  const index = item.kind ? kindOrder.indexOf(item.kind) : -1;
  return index === -1 ? kindOrder.length : index;
};

export function GearSection() {
  const { lang, t } = useLang();
  const content = useContent();
  const { gear } = content;
  const editing = useEditing();
  const bundles = editing ? content.all.bundle : content.bundles;
  const empty = gear.length + bundles.length === 0;
  const items = gear.toSorted((a, b) => orderOf(a) - orderOf(b));
  const days = useBookingStore((state) => state.days);
  const changeDays = useBookingStore((state) => state.changeDays);

  return (
    <section id="sewa" className="px-gutter bg-white py-[clamp(64px,8vw,120px)]">
      <h2 className="-ml-[.05em] text-[min(12.9vw,192px)]/[.92] font-extrabold tracking-[-.06em] whitespace-nowrap text-forest">
        {t(text.title)}
      </h2>
      <div className="mt-[clamp(16px,2.4vw,36px)] mb-[clamp(24px,3vw,44px)] flex flex-wrap items-center justify-between gap-x-12 gap-y-5">
        <p className="max-w-[32em] text-slate">{t(empty ? text.empty : text.intro)}</p>
        {!empty && (
          <div className="flex items-center gap-4 font-semibold">
            {t(text.rentalTime)}
            <QuantityStepper
              value={formatDays(days, lang)}
              label={t(text.rentalTime)}
              onChange={changeDays}
              className="w-47.5"
            />
          </div>
        )}
      </div>

      {/* grid-flow-dense mengisi celah kalau jumlah kartu lebar dan sempit dari katalog tidak pas. */}
      <div className={cn("grid grid-flow-dense grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4", !empty && "md:auto-rows-[clamp(430px,33vw,500px)]")}>
        {items.map((item) => (
          <GearCard key={item.id} item={item} />
        ))}

        {editing && (
          <article className="flex min-h-92.5 flex-col rounded-2xl border-3 border-dashed border-forest p-4 md:min-h-0 md:p-5">
            <h3 className="text-[min(6.4vw,26px)]/[.96] font-extrabold tracking-[-.045em] md:text-[clamp(27px,2.9vw,42px)]/[.96]">
              Alat baru
            </h3>
            <p className="mt-3.5 leading-normal">Langsung tampil di web dan masuk ke tab Catalog.</p>
            <EditButton target={{ section: "gear" }} className="mt-auto min-h-12 px-2">
              Tambah alat
            </EditButton>
            <EditButton target={{ section: "bundle" }} className="mt-2 min-h-12 px-2">
              Tambah paket alat
            </EditButton>
          </article>
        )}

        <article className={cn("flex min-h-92.5 flex-col rounded-2xl bg-sand p-4 md:min-h-0 md:p-5", empty && "col-span-2 min-h-60 md:min-h-70")}>
          <h3 className="text-[min(6.4vw,26px)]/[.96] font-extrabold tracking-[-.045em] md:text-[clamp(27px,2.9vw,42px)]/[.96]">
            {t(empty ? text.emptyTitle : text.otherTitle)}
          </h3>
          <p className="mt-3.5 leading-normal">{t(text.otherBody)}</p>
          <ButtonLink href={whatsappLink(t(text.otherMessage))} variant="whatsapp" className="mt-auto min-h-12 px-2">
            {t(text.otherAsk)}
          </ButtonLink>
        </article>

        {bundles.map((bundle) => (
          <BundleCard key={bundle.id} bundle={bundle} />
        ))}
      </div>

      <GearDock />
    </section>
  );
}
