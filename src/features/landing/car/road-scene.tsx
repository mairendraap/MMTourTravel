"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import car from "@/assets/images/sections/car-driver.webp";
import { carDestinations, type CarDestinationId } from "@/content/car";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";

/** Letak papan ke-n di jalan, dalam persen lebar. */
const signPosition = (index: number, count: number) =>
  count === 1 ? 46 : 13 + (index / (count - 1)) * 68;

/** Jalan, papan tujuan, dan mobil yang berhenti di tujuan terakhir. */
export function RoadScene({ stops }: { stops: CarDestinationId[] }) {
  const { t } = useLang();
  const carRef = useRef<HTMLDivElement>(null);
  const route = stops.join(",");
  const carAt = stops.length > 0 ? signPosition(stops.length - 1, stops.length) : 24;

  // Badan mobil sedikit mengayun tiap kali rutenya berubah.
  const firstRoute = useRef(route);
  useEffect(() => {
    if (firstRoute.current === route) return;
    firstRoute.current = "";
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    carRef.current?.animate(
      [
        { transform: "none" },
        { transform: "rotate(-1.1deg) translateY(-2px)", offset: 0.2 },
        { transform: "rotate(.3deg) translateY(1px)", offset: 0.55 },
        { transform: "rotate(1deg)", offset: 0.82 },
        { transform: "none" },
      ],
      { duration: 1100, easing: "ease-in-out" },
    );
  }, [route]);

  return (
    <div
      aria-hidden="true"
      className="relative flex-1 [--car:min(58vw,240px)] md:[--car:clamp(270px,27vw,410px)]"
    >
      <div className="absolute bottom-0 left-[-100vw] h-(--road) w-[calc(200vw+900px)] border-t-4 border-[#e9dcc0]/70 bg-[#26343d]">
        <div
          className="absolute inset-x-0 top-[46%] h-1 bg-[repeating-linear-gradient(90deg,var(--color-cream)_0_44px,transparent_44px_88px)] transition-[translate] duration-1100 ease-glide"
          style={{ translate: `${stops.length * -176}px 0` }}
        />
      </div>

      {carDestinations.map(({ id, name }) => {
        const index = stops.indexOf(id);
        const shown = index >= 0;
        return (
          <div
            key={id}
            className={cn(
              "absolute bottom-[calc(var(--road)-2px)] flex -translate-x-1/2 flex-col items-center transition-[left,opacity] duration-1100 ease-glide",
              !shown && "opacity-0",
            )}
            // Papan baru datang dari kanan, seperti dilihat dari mobil yang melaju.
            style={{ left: shown ? `${signPosition(index, stops.length)}%` : "112%" }}
          >
            <span className="flex items-center gap-1.5 rounded-lg border-2 border-white bg-forest px-1.5 py-1.5 font-display text-xs/none font-bold whitespace-nowrap text-white md:gap-2 md:px-3 md:py-2.5 md:text-base/none">
              <span className="tabular-nums opacity-75 max-md:hidden">{shown ? index + 1 : ""}</span>
              {t(name)}
            </span>
            <span className="h-[calc(var(--car)*.34)] w-1 bg-white md:w-1.5" />
          </div>
        );
      })}

      <div
        className="absolute bottom-[calc(var(--road)*.3)] w-(--car) -translate-x-1/2 transition-[left] duration-1100 ease-glide"
        style={{ left: `min(${carAt}%, calc(100% - var(--car) / 2 - 8px))` }}
      >
        <div className="absolute inset-x-[3%] -bottom-[4%] h-[14%] rounded-full bg-black/55 blur-md" />
        <div ref={carRef} className="relative">
          <Image src={car} alt="" sizes="(max-width: 860px) 240px, 410px" className="h-auto w-full" />
        </div>
      </div>
    </div>
  );
}
