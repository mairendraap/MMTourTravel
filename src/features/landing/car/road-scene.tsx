"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import jeep from "@/assets/images/sections/car-jeep.webp";
import pajero from "@/assets/images/sections/car-pajero.webp";
import { carDestinations, carVehicle, type CarDestinationId } from "@/content/car";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";

/** Letak papan ke-n di jalan, dalam persen lebar. */
const signPosition = (index: number, count: number) =>
  count === 1 ? 46 : 13 + (index / (count - 1)) * 68;

/** Kendaraan di jalan. Lebarnya dibanding --car, supaya tingginya kira-kira sama. */
const vehicles = {
  pajero: { src: pajero, width: 1 },
  jeep: { src: jeep, width: 0.97 },
};

/** Jalan, papan tujuan, dan mobil yang berhenti di tujuan terakhir. Rute lewat Djawatan memakai jeep. */
export function RoadScene({ stops }: { stops: CarDestinationId[] }) {
  const { t } = useLang();
  const carRef = useRef<HTMLDivElement>(null);
  const route = stops.join(",");
  const carAt = stops.length > 0 ? signPosition(stops.length - 1, stops.length) : 24;
  const vehicle = carVehicle(stops);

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
            <span className="h-[calc(var(--car)*.4)] w-1 bg-white md:w-1.5" />
          </div>
        );
      })}

      <div
        className="absolute bottom-[calc(var(--road)*.3)] -translate-x-1/2 transition-[left,width] duration-1100 ease-glide"
        style={{
          width: `calc(var(--car) * ${vehicles[vehicle].width})`,
          left: `min(${carAt}%, calc(100% - var(--car) / 2 - 8px))`,
        }}
      >
        <div className="absolute inset-x-[6%] -bottom-[3%] h-[12%] rounded-full bg-black/55 blur-md" />
        <div ref={carRef} className="relative">
          {/* Dua kendaraan ditumpuk: yang aktif muncul memantul, yang lain mengecil lalu hilang. */}
          {(Object.keys(vehicles) as (keyof typeof vehicles)[]).map((key) => (
            <Image
              key={key}
              src={vehicles[key].src}
              alt=""
              sizes="(max-width: 860px) 210px, 350px"
              className={cn(
                "h-auto w-full origin-bottom transition-[opacity,scale,translate] ease-[cubic-bezier(.34,1.56,.64,1)]",
                key === vehicle
                  ? "relative scale-100 opacity-100 delay-300 duration-600"
                  : "absolute inset-x-0 bottom-0 translate-y-[6%] scale-75 opacity-0 duration-300",
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
