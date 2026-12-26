"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import jeep from "@/assets/images/sections/car-jeep.webp";
import { useLang } from "@/hooks/use-lang";
import type { Destination } from "@/content/destinations";
import { cn } from "@/lib/cn";

/** Jarak marka jalan bergeser tiap ganti slide. Kelipatan 88px, panjang satu marka dan jaraknya. */
const ROAD_SHIFT = 88 * 9;

interface Props {
  slide: { step: number; index: number; previous: number };
  destinations: Destination[];
}

/** Jalan, papan nama tempat, dan jeep. Papan baru datang dari kanan, seperti dilihat dari mobil yang melaju. */
export function RoadScene({ slide, destinations }: Props) {
  const { t } = useLang();
  const jeepRef = useRef<HTMLDivElement>(null);
  const { step, index, previous } = slide;

  // Badan jeep sedikit mengayun tiap kali tempatnya berganti.
  useEffect(() => {
    if (step === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    jeepRef.current?.animate(
      [
        { transform: "none" },
        { transform: "rotate(-1.1deg) translateY(-2px)", offset: 0.2 },
        { transform: "rotate(.3deg) translateY(1px)", offset: 0.55 },
        { transform: "rotate(1deg)", offset: 0.82 },
        { transform: "none" },
      ],
      { duration: 1100, easing: "ease-in-out" },
    );
  }, [step]);

  const signs = [
    { key: step - 1, destination: destinations[previous], leaving: true },
    { key: step, destination: destinations[index], leaving: false },
  ].filter(({ destination }) => destination);

  return (
    <div className="absolute inset-0 z-2 [--car:min(62vw,260px)] md:[--car:clamp(290px,28vw,430px)]">
      <div className="absolute inset-x-0 bottom-0 h-(--road) border-t-4 border-[#e9dcc0]/70 bg-[#26343d]">
        <div
          className="absolute inset-x-0 top-[46%] h-1 bg-[linear-gradient(90deg,var(--color-cream)_50%,transparent_50%)] bg-size-[88px_100%] transition-[background-position] duration-1100 ease-glide"
          style={{ backgroundPosition: `${step * -ROAD_SHIFT}px 0` }}
        />
      </div>

      <div>
        {signs.map(({ key, destination, leaving }) => (
          <div
            key={key}
            aria-hidden={leaving}
            className={cn(
              "absolute bottom-[calc(var(--road)-2px)] left-1/2 flex flex-col items-center transition-[translate] duration-1100 ease-glide starting:translate-x-[100vw]",
              destination.signSide === "left" ? "md:left-[27%]" : "md:left-[73%]",
              leaving ? "-translate-x-[130vw]" : "-translate-x-1/2",
            )}
          >
            <div
              className="rounded-2xl border-4 border-white px-5 pt-3 pb-4 md:rounded-3xl md:border-[6px] md:px-8 md:pt-4 md:pb-6"
              style={{ backgroundColor: destination.colors.background, color: destination.colors.text }}
            >
              <p className="font-display text-[clamp(32px,10vw,56px)]/[1.05] font-extrabold tracking-[-.045em] whitespace-nowrap md:text-[clamp(44px,5vw,80px)]/[1.05]">
                {t(destination.name)}
              </p>
            </div>
            <div className="flex h-65 w-1/2 justify-between lg:h-[clamp(310px,23vw,370px)]">
              <span className="w-1.5 bg-white md:w-2" />
              <span className="w-1.5 bg-white md:w-2" />
            </div>
          </div>
        ))}
      </div>

      <div className="absolute bottom-[calc(var(--road)*.3)] left-1/2 w-(--car) -translate-x-1/2 md:left-[72%]">
        <div className="absolute inset-x-[6%] -bottom-[3%] h-[12%] rounded-full bg-black/55 blur-md" />
        <div ref={jeepRef} className="relative">
          <Image src={jeep} alt="" sizes="(max-width: 860px) 260px, 430px" className="h-auto w-full" />
        </div>
      </div>
    </div>
  );
}
