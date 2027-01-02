"use client";

import Image from "next/image";
import { useState, type CSSProperties, type PointerEvent } from "react";
import { ButtonLink } from "@/components/ui/button";
import { DEFAULT_SCENE, heroScenes } from "@/content/hero";
import { EditButton } from "@/features/admin/edit-button";
import { useContent } from "@/hooks/use-content";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { loc } from "@/lib/localized";
import { TimeSlider } from "./time-slider";

const text = {
  question: loc("Jam berapa yang paling bagus di", "What is the best hour in"),
  book: loc("Pesan Sekarang", "Book Now"),
  seeTours: loc("Lihat paket", "See tours"),
};

/** Tinggi tulisan "Banyuwangi?" menyesuaikan gambar tiap waktu. */
const wordPosition: Record<string, string> = {
  night: "top-[36%] md:top-[27%]",
  "blue-fire": "top-[29%] md:top-[40%]",
  sunrise: "top-[37%] md:top-[26%]",
  savanna: "top-[49%] md:top-[47%]",
  sunset: "top-[33%] md:top-[26%]",
};

/**
 * Di layar pendek, gambar dipotong supaya panel jam tetap terlihat.
 * 0 = potong bawah saja, 100 = potong atas saja.
 */
const cropFromTop: Record<string, number> = { "blue-fire": 40, savanna: 60 };

const sunOffset: Record<string, string> = {
  sunrise: "mt-[30px] md:mt-0",
  sunset: "mt-3 md:mt-0",
};

const layerClass =
  "pointer-events-none absolute -inset-[1%] size-[102%] max-w-none object-cover transition-opacity duration-800 translate-x-[calc(var(--pointer-x)*-6px)] translate-y-[calc(var(--pointer-y)*-4px)]";

/** Nilai di antara dua waktu, supaya matahari dan jam bergerak halus. */
const interpolate = (position: number, pick: (index: number) => number) => {
  const start = Math.min(heroScenes.length - 2, Math.floor(position));
  return pick(start) + (pick(start + 1) - pick(start)) * (position - start);
};

const formatClock = (minutes: number) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(minutes / 60))}.${pad(minutes % 60)}`;
};

/** Gambar ikut bergeser sedikit mengikuti penunjuk. */
const followPointer = (event: PointerEvent<HTMLDivElement>) => {
  const scene = event.currentTarget;
  const box = scene.getBoundingClientRect();
  const x = ((event.clientX - box.left) / box.width) * 2 - 1;
  const y = ((event.clientY - box.top) / box.height) * 2 - 1;
  scene.style.setProperty("--pointer-x", x.toFixed(3));
  scene.style.setProperty("--pointer-y", y.toFixed(3));
};

export function Hero() {
  const { t } = useLang();
  const { summary } = useContent();
  const [position, setPosition] = useState(DEFAULT_SCENE);

  const activeIndex = Math.round(position);
  const scene = heroScenes[activeIndex];
  const crop = cropFromTop[scene.id] ?? 0;
  const clock = formatClock(Math.round(interpolate(position, (i) => heroScenes[i].minutes)));

  const layers = (layer: "back" | "front") =>
    heroScenes.map((item, index) => (
      <Image
        key={item.id}
        src={item.images[layer]}
        alt=""
        sizes="(max-width: 860px) 180vw, 102vw"
        loading="eager"
        fetchPriority={index === DEFAULT_SCENE ? "high" : "low"}
        className={cn(
          layerClass,
          layer === "front" && "z-3",
          layer === "front" && item.id === "blue-fire" && "max-md:filter-[opacity(.4)]",
        )}
        style={{
          objectPosition: item.images.focus,
          opacity: index !== activeIndex ? 0 : layer === "front" && item.id === "blue-fire" ? 0.82 : 1,
        }}
      />
    ));

  return (
    <header
      // Gambar + panel pas satu layar. Di ponsel ada ruang untuk menu melayang.
      className="flex min-h-svh flex-col pb-(--mobile-nav) transition-colors duration-700 md:h-[min(100svh,92vw)] md:min-h-150 md:pb-0"
      style={{ backgroundColor: scene.colors.panel, color: scene.colors.panelText }}
    >
      <div
        onPointerMove={followPointer}
        className="relative min-h-82 flex-1 overflow-hidden [--art:min(118vw,620px)] md:min-h-0 md:[--art:clamp(540px,52vw,1000px)]"
        style={{ "--pointer-x": 0, "--pointer-y": 0 } as CSSProperties}
      >
        <p
          aria-hidden="true"
          className="px-gutter absolute inset-x-0 top-23.5 z-4 text-[clamp(22px,2.7vw,50px)]/[1.15] font-display font-bold tracking-[-.03em] transition-colors duration-700 md:top-[clamp(100px,9.2vw,180px)]"
          style={{ color: scene.colors.nav }}
        >
          {t(text.question)}
        </p>

        {/* Gambar, matahari, dan tulisan satu bidang, supaya letaknya tetap cocok saat dipotong. */}
        <div
          className="absolute inset-x-0 h-(--art) min-h-full transition-[top,translate] duration-900 ease-glide"
          style={{ top: `${crop}%`, translate: `0 ${-crop}%` }}
        >
          {layers("back")}
          <div
            aria-hidden="true"
            className={cn(
              "absolute z-1 aspect-square w-[clamp(120px,17vw,320px)] -translate-1/2 rounded-full transition-[left,top,background-color,opacity] duration-600",
              sunOffset[scene.id],
            )}
            style={{
              left: `${interpolate(position, (i) => heroScenes[i].sun.x)}%`,
              top: `${interpolate(position, (i) => heroScenes[i].sun.y)}%`,
              backgroundColor: scene.sun.color,
              opacity: position < 1.2 ? 0 : 1,
            }}
          />
          <h1>
            <span className="sr-only">{t(text.question)} </span>
            <span
              className={cn(
                "absolute inset-x-0 z-2 text-center text-[15.7vw]/[.8] font-extrabold tracking-[-.055em] whitespace-nowrap transition-[top,color] duration-900 ease-glide translate-x-[calc(var(--pointer-x)*10px)] translate-y-[calc(var(--pointer-y)*6px)] md:text-[15.9vw]/[.8]",
                wordPosition[scene.id],
              )}
              style={{ color: scene.colors.word }}
            >
              <span className="block animate-word-rise">Banyuwangi?</span>
            </span>
          </h1>
          {layers("front")}
        </div>

        {/* Ringkasan perusahaan / Banyuwangi di atas gambar hero, di bawah tulisan Banyuwangi. */}
        <div className="px-gutter pointer-events-none absolute inset-x-0 bottom-1.5 z-4 text-center md:bottom-5 lg:bottom-7">
          <p className="mx-auto max-w-3xl text-[10px]/[1.35] font-medium text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)] sm:text-[11px]/[1.4] md:text-[15px]/[1.55] lg:text-base/[1.6]">
            {t(summary.body)}
          </p>
          <EditButton target={{ section: "summary", id: "utama" }} className="pointer-events-auto mt-1.5 md:mt-2">
            Edit ringkasan perusahaan/tour
          </EditButton>
        </div>
      </div>

      <div className="px-gutter grid items-center gap-[clamp(24px,3vw,56px)] py-5.5 md:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        <div aria-live="polite" className="flex items-center gap-5">
          <div className="min-w-[2.95em] font-display text-[clamp(52px,5vw,84px)] leading-none font-extrabold tracking-[-.05em]">
            {clock}
          </div>
          <p className="leading-[1.45]">
            <strong className="block font-semibold">{t(scene.place)}</strong>
            {t(scene.caption)}
          </p>
        </div>

        <TimeSlider
          position={position}
          activeIndex={activeIndex}
          clock={clock}
          knobColor={scene.sun.color}
          panelColor={scene.colors.panel}
          onChange={setPosition}
          className="md:col-span-full md:row-start-2 lg:col-span-1 lg:row-start-auto"
        />

        <div className="flex gap-2.5">
          <ButtonLink
            href="/pesan"
            variant="plain"
            className="flex-1 px-3 whitespace-nowrap md:flex-none md:px-7"
            style={{ backgroundColor: scene.colors.cta, color: scene.colors.ctaText }}
          >
            {t(text.book)}
          </ButtonLink>
          <ButtonLink
            href="#paket"
            variant="plain"
            className="flex-1 px-3 whitespace-nowrap inset-ring-2 inset-ring-current md:flex-none md:px-5.5"
          >
            {t(text.seeTours)}
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}
