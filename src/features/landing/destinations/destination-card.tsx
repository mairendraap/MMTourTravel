"use client";

import { Pause, Play } from "lucide-react";
import { SmoothSwap } from "@/components/ui/smooth-swap";
import type { Destination } from "@/content/destinations";
import { EditButton } from "@/features/admin/edit-button";
import { HiddenBadge } from "@/features/admin/hidden-badge";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { loc } from "@/lib/localized";

const text = {
  choose: loc("Pilih tempat", "Choose a place"),
  pause: loc("Jeda slideshow", "Pause slideshow"),
  play: loc("Putar slideshow", "Play slideshow"),
  from: loc("km dari Banyuwangi", "km from Banyuwangi"),
};

interface Props {
  slide: { step: number; index: number };
  destinations: Destination[];
  paused: boolean;
  /** Slideshow sedang jalan: tidak dijeda dan terlihat di layar. */
  playing: boolean;
  onShow: (index: number) => void;
  onPausedChange: (paused: boolean) => void;
  className?: string;
}

/** Patok kilometer di pinggir jalan: jarak tempat ini dari kota Banyuwangi. */
function KilometreStone({ distance, className }: { distance: number; className?: string }) {
  const { t } = useLang();
  return (
    <div
      className={cn(
        "overflow-hidden rounded-t-full border-4 border-b-0 border-white bg-white text-center text-ink md:border-[6px] md:border-b-0",
        className,
      )}
    >
      <span className="sr-only">
        {distance} {t(text.from)}
      </span>
      <div aria-hidden="true">
        <p className="rounded-t-full bg-sunrise pt-4 pb-1 font-display text-[10px]/none font-extrabold tracking-[-.02em] md:pt-12 md:pb-3 md:text-[17px]/none">
          Banyuwangi
        </p>
        <p className="pt-1.5 font-display text-[26px]/[.9] font-extrabold tracking-[-.06em] tabular-nums md:pt-3 md:text-[60px]/[.9]">
          <span className="mr-0.5 align-[.22em] text-[.5em]">±</span>
          {distance}
        </p>
        <p className="pb-2 text-xs/[1.2] font-bold md:pb-5 md:text-lg/[1.2]">km</p>
      </div>
    </div>
  );
}

/** Papan informasi tempat yang sedang tampil. Warnanya ikut tempatnya, garis rutenya mengatur slideshow. */
export function DestinationCard({ slide, destinations, paused, playing, onShow, onPausedChange, className }: Props) {
  const { t } = useLang();
  const { colors } = destinations[slide.index];
  const Icon = paused ? Play : Pause;

  return (
    <div
      className={cn(
        "rounded-2xl border-3 border-white px-4 pt-3.5 transition-colors duration-700 md:rounded-3xl md:border-[6px] md:px-7 md:pt-5",
        className,
      )}
      style={{ backgroundColor: colors.background, color: colors.text }}
    >
      <div className="flex items-start gap-2">
        {/* Garis rute: tiap titik satu tempat. */}
        <div role="group" aria-label={t(text.choose)} className="grid min-w-0 flex-1 auto-cols-fr grid-flow-col">
          {destinations.map(({ id, name }, index) => {
            const active = index === slide.index;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => onShow(index)}
                className="group relative min-h-13 pt-6.5 text-left text-sm/[1.4] font-bold whitespace-nowrap md:text-[15px]/[1.4]"
              >
                <span aria-hidden="true" className="absolute top-[11px] right-0 left-0 h-0.5 bg-current/30">
                  {/* Garis terisi sampai titik berikutnya, sekaligus penghitung waktu. Tanpa animasi
                      (kurangi gerakan), slide tidak berganti sendiri. */}
                  {active && (
                    <span
                      key={slide.step}
                      onAnimationEnd={() => onShow((index + 1) % destinations.length)}
                      className="block h-full origin-left animate-slide-timer"
                      style={{ backgroundColor: colors.accent, animationPlayState: playing ? "running" : "paused" }}
                    />
                  )}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-1 left-0 size-4 rounded-full border-3 transition-[background-color,border-color,scale] duration-500",
                    !active && "group-hover:scale-125",
                  )}
                  style={{
                    borderColor: active ? colors.accent : "currentColor",
                    backgroundColor: active ? colors.accent : colors.background,
                  }}
                />
                {/* Nama di papan sudah besar, jadi di layar sempit cukup titiknya. */}
                <span
                  className={cn(
                    "block pr-2 transition-opacity duration-300",
                    !active && "opacity-80 group-hover:opacity-100",
                    destinations.length > 4 && "md:text-[13px]/[1.35]",
                    destinations.length > 2 && "max-md:sr-only",
                  )}
                >
                  {t(name)}
                </span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-label={t(paused ? text.play : text.pause)}
          onClick={() => onPausedChange(!paused)}
          className="-mt-2.5 -mr-2 grid size-11 flex-none place-items-center rounded-full transition-colors duration-300 hover:bg-current/15 motion-reduce:hidden"
        >
          <Icon aria-hidden="true" className="size-4.5 fill-current" />
        </button>
      </div>

      <EditButton target={{ section: "destination", id: destinations[slide.index].id }} className="mt-4">
        Edit tempat ini
      </EditButton>{" "}
      <EditButton target={{ section: "destination" }} className="mt-4">
        Tambah tempat
      </EditButton>
      {destinations[slide.index].hidden && <HiddenBadge className="mt-3 block" />}

      <div className="mt-3 md:mt-5" aria-live={playing ? "off" : "polite"}>
        <SmoothSwap id={slide.index}>
          {(index) => {
            const place = destinations[index] ?? destinations[0];
            return (
              <div className="grid grid-cols-[minmax(0,1fr)_76px] items-end gap-x-3 md:grid-cols-[minmax(0,1fr)_148px] md:gap-x-7">
                <div className="max-md:col-span-2">
                  <h3 className="text-2xl/[1.06] font-extrabold tracking-[-.045em] text-balance md:text-[42px]/[1]">
                    {t(place.headline)}
                  </h3>
                  <p className="mt-2 text-xs/[1.45] md:mt-3 md:text-[17px]/[1.5]">{t(place.story)}</p>
                </div>
                {/* Patok berdiri di tepi bawah kartu, seperti di pinggir jalan. */}
                <KilometreStone distance={place.distanceKm} className="max-md:order-last md:row-span-2" />
                <p className="mt-2 self-center pb-3 text-xs/[1.4] font-semibold md:mt-3 md:self-end md:pb-7 md:text-[17px]/[1.45]">{t(place.tip)}</p>
              </div>
            );
          }}
        </SmoothSwap>
      </div>
    </div>
  );
}
