"use client";

import { ChevronDown } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { EditButton } from "@/features/admin/edit-button";
import { HiddenBadge } from "@/features/admin/hidden-badge";
import { ButtonLink } from "@/components/ui/button";
import { PosterArt, posterFocus, posterWordColor } from "@/features/booking/shared/poster-art";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";
import { useBookingStore } from "@/stores/booking-store";
import { useEditing } from "@/stores/admin-store";
import type { TourPackage } from "@/types";

const text = {
  included: loc("Sudah termasuk:", "Included:"),
  perPerson: loc("per orang, minimal 2", "per person, minimum 2"),
  book: loc("Pesan paket ini", "Book this tour"),
  showRundown: loc("Lihat jam & rundown", "Show schedule & rundown"),
  hideRundown: loc("Tutup jam & rundown", "Hide schedule & rundown"),
};

interface Props {
  tour: TourPackage;
  open: boolean;
  onOpen: () => void;
}

export function PackagePoster({ tour, open, onOpen }: Props) {
  const { t } = useLang();

  return (
    <article
      data-closed={open ? undefined : ""}
      className={cn(
        "group relative isolate flex flex-[0_0_min(74cqw,320px)] snap-start flex-col overflow-hidden rounded-2xl transition-[flex-basis] duration-750 ease-glide lg:block lg:flex-initial",
        open ? "lg:basis-[calc(100%-var(--closed)*(var(--strip)+10px))]" : "lg:basis-(--strip)",
      )}
      style={
        {
          "--focus": posterFocus(tour.id),
          backgroundColor: tour.colors.background,
          color: posterWordColor(tour),
        } as CSSProperties
      }
    >
      <div
        className={cn(
          "@container relative aspect-[16/10] w-full flex-none overflow-hidden transition-[translate,scale] duration-750 ease-glide lg:absolute lg:top-0 lg:left-0 lg:aspect-auto lg:h-full lg:w-(--poster-w)",
          !open &&
            "lg:translate-x-[calc(var(--strip)/2-var(--poster-w)*var(--focus))] lg:group-hover:scale-104",
        )}
      >
        <PosterArt
          tour={tour}
          sizes="(max-width: 1180px) 620px, 800px"
          imageClassName={{
            single: "inset-0 size-full object-cover object-[50%_30%] lg:object-bottom",
            layered: "top-[31%] -left-[32%] w-[150%] -rotate-8",
          }}
          word={{
            className: cn(
              "transition-[opacity,translate] duration-900",
              open ? "lg:delay-300" : "lg:translate-y-[40%] lg:opacity-0 lg:duration-300",
            ),
          }}
        />
      </div>

      <button
        type="button"
        onClick={onOpen}
        aria-expanded={open}
        tabIndex={open ? -1 : 0}
        className={cn(
          "absolute inset-0 z-3 hidden flex-col items-center justify-between px-2 py-5 transition-opacity duration-300 lg:flex",
          open ? "pointer-events-none opacity-0" : "delay-350",
        )}
      >
        <span className="rotate-180 text-4xl leading-none font-extrabold tracking-[-.045em] whitespace-nowrap [writing-mode:vertical-rl] xl:text-[42px]">
          {t(tour.posterWord).replace("\n", " ")}
        </span>
        {tour.hidden && <HiddenBadge />}
        <span className="max-w-full rounded-full bg-white px-1.5 py-2 font-sans text-[10.5px] leading-none font-semibold tracking-tight whitespace-nowrap text-ink xl:px-2 xl:py-2.5 xl:text-[11.5px]">
          {formatRupiah(tour.pricePerPerson)}
        </span>
      </button>

      <PackageDetails tour={tour} open={open} />
    </article>
  );
}

function PackageDetails({ tour, open }: { tour: TourPackage; open: boolean }) {
  const { t } = useLang();
  const { setMode, setPackage, setOpenSlot } = useBookingStore();
  const editing = useEditing();
  const [rundownOpen, setRundownOpen] = useState(false);

  const startBooking = () => {
    setMode("tour");
    setPackage(tour.id);
    setOpenSlot("when");
  };

  return (
    <div
      className={cn(
        "relative z-2 mx-2 -mt-4 mb-2 flex flex-1 flex-col rounded-[10px] bg-white p-3.5 text-ink transition-opacity duration-450 lg:absolute lg:inset-y-2 lg:left-(--poster-w) lg:m-0 lg:w-[calc(100cqw-var(--closed)*(var(--strip)+10px)-8px-var(--poster-w))] lg:p-5 xl:p-6",
        open ? "lg:delay-350" : "lg:invisible lg:opacity-0 lg:duration-200",
      )}
    >
      <h3 className="text-xl/[1.08] font-extrabold tracking-[-.04em] text-balance text-ocean lg:text-3xl/[1.02]">
        {t(tour.name)}
      </h3>
      {tour.hidden && <HiddenBadge className="mt-2" />}
      <p className="mt-1 text-xs text-slate lg:mt-2 lg:text-[15px]">
        {t(tour.highlights)}. {t(tour.duration)}.
      </p>

      <button
        type="button"
        aria-expanded={rundownOpen}
        onClick={() => setRundownOpen((prev) => !prev)}
        className="mt-2.5 flex w-full items-center justify-between rounded-lg bg-mist px-2.5 py-1.5 text-left font-display text-xs font-bold text-ocean transition-colors hover:bg-sky/60 lg:hidden"
      >
        <span>{t(rundownOpen ? text.hideRundown : text.showRundown)}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn("size-4 shrink-0 transition-transform duration-300", rundownOpen && "rotate-180")}
        />
      </button>

      <div
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-400 ease-glide lg:mb-auto lg:block lg:flex-1",
          rundownOpen ? "mt-2 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 lg:opacity-100",
        )}
      >
        <div className="min-h-0 overflow-hidden lg:overflow-visible">
          <ol className="flex flex-none flex-col justify-between bg-[repeating-linear-gradient(var(--color-ocean)_0_2px,transparent_2px_9px)] bg-size-[10px_100%] bg-no-repeat py-0.5 pl-6.5 lg:mt-5 lg:max-h-100 lg:flex-1">
            {tour.itinerary.map((stop, index) => (
              <li key={index} className="grid grid-cols-[56px_minmax(0,1fr)] items-baseline gap-2.5 py-1.5 text-sm/[1.35] lg:py-2 lg:text-[15px]/[1.35]">
                <span className="font-display text-base leading-snug font-extrabold tracking-[-.03em] text-ocean lg:text-lg">
                  {stop.time}
                </span>
                <span>{t(stop.activity)}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <p className="mt-2.5 mb-2.5 text-[11.5px]/[1.4] text-slate lg:my-4 lg:text-sm/[1.45]">
        <strong className="font-semibold text-ink">{t(text.included)}</strong> {t(tour.included)}
      </p>
      <div className="mt-auto flex flex-wrap items-center gap-x-2.5 gap-y-2 border-t-2 border-ocean pt-2.5 text-[11px]/[1.3] text-slate md:gap-x-4 md:text-sm/[1.35] lg:mt-0 lg:gap-y-3 lg:pt-4">
        <div>
          <strong className="block font-display text-lg font-extrabold tracking-[-.04em] whitespace-nowrap text-ocean md:text-[26px]">
            {formatRupiah(tour.pricePerPerson)}
          </strong>
          {t(text.perPerson)}
        </div>
        {editing ? (
          <EditButton target={{ section: "package", id: tour.id }} className="ml-auto min-h-8.5 flex-none text-xs whitespace-nowrap md:ml-0 md:min-h-13 md:flex-[1_0_150px] md:text-sm">
            Edit paket ini
          </EditButton>
        ) : (
          <ButtonLink href="/pesan" onClick={startBooking} className="ml-auto min-h-8.5 flex-none px-3.5 text-xs/none whitespace-nowrap md:ml-0 md:min-h-13 md:flex-[1_0_150px] md:px-3 md:text-base/none">
            {t(text.book)}
          </ButtonLink>
        )}
      </div>
    </div>
  );
}
