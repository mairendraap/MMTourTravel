"use client";

import { useEffect, useRef } from "react";
import { useLang } from "@/hooks/use-lang";
import type { Destination, VehicleType } from "@/content/destinations";
import { cn } from "@/lib/cn";
import { VehicleSprite } from "./vehicles";

/** Jarak marka jalan / riak laut bergeser tiap ganti slide. Kelipatan 88px, panjang satu marka dan jaraknya. */
const ROAD_SHIFT = 88 * 9;

interface Props {
  slide: { step: number; index: number; previous: number };
  destinations: Destination[];
}

/** Jalan/laut, papan nama tempat, dan kendaraan. Papan baru datang dari kanan, seperti dilihat dari kendaraan yang melaju. */
export function RoadScene({ slide, destinations }: Props) {
  const { t } = useLang();
  const vehicleRef = useRef<HTMLDivElement>(null);
  const { step, index, previous } = slide;

  const active = destinations[index];
  const prev = previous >= 0 ? destinations[previous] : undefined;
  const activeVehicle: VehicleType = active?.vehicle ?? "jeep";
  const prevVehicle: VehicleType | undefined = prev ? (prev.vehicle ?? "jeep") : undefined;
  const isSea = active?.terrain === "sea";
  const vehicleChanged = prevVehicle !== undefined && prevVehicle !== activeVehicle;

  // Badan kendaraan mengayun tiap kali tempatnya berganti (ombak lebih lembut untuk kapal).
  useEffect(() => {
    if (step === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const keyframes = isSea
      ? [
          { transform: "none" },
          { transform: "translateY(-4px) rotate(-1.3deg)", offset: 0.25 },
          { transform: "translateY(3px) rotate(1.4deg)", offset: 0.58 },
          { transform: "translateY(-2px) rotate(-0.6deg)", offset: 0.84 },
          { transform: "none" },
        ]
      : [
          { transform: "none" },
          { transform: "rotate(-1.1deg) translateY(-2px)", offset: 0.2 },
          { transform: "rotate(.3deg) translateY(1px)", offset: 0.55 },
          { transform: "rotate(1deg)", offset: 0.82 },
          { transform: "none" },
        ];
    vehicleRef.current?.animate(keyframes, { duration: 1100, easing: "ease-in-out" });
  }, [step, isSea]);

  const signs = [
    { key: step - 1, destination: prev, leaving: true },
    { key: step, destination: active, leaving: false },
  ].filter((item): item is { key: number; destination: Destination; leaving: boolean } => Boolean(item.destination));

  return (
    <div className="absolute inset-0 z-2 [--car:min(48vw,190px)] md:[--car:clamp(290px,28vw,430px)]">
      {/* Lintasan bawah: bertransisi antara jalan aspal dan ombak laut. */}
      <div
        className={cn(
          "absolute inset-x-0 bottom-0 h-(--road) border-t-4 transition-[background-color,border-color] duration-1100 ease-glide",
          isSea ? "border-transparent bg-[#0b4f6c]" : "border-[#e9dcc0]/70 bg-[#26343d]",
        )}
      >
        {/* Puncak ombak bergelombang di tepi atas laut */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 -top-5 h-6 transition-opacity duration-1100 ease-glide",
            isSea ? "opacity-100" : "opacity-0",
          )}
        >
          <div
            className="h-full w-full bg-repeat-x transition-[background-position] duration-1100 ease-glide"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 24' preserveAspectRatio='none'%3E%3Cpath d='M0 14 Q 30 2 60 14 T 120 14 L 120 24 L 0 24 Z' fill='%23127896'/%3E%3Cpath d='M0 14 Q 30 2 60 14 T 120 14' fill='none' stroke='%23bfe3e8' stroke-width='3' stroke-opacity='0.85'/%3E%3C/svg%3E")`,
              backgroundSize: "120px 24px",
              backgroundPosition: `${step * -ROAD_SHIFT}px 0`,
            }}
          />
        </div>

        {/* Gradasi air laut */}
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 bg-[linear-gradient(180deg,#127896_0%,#0b4f6c_55%,#07364b_100%)] transition-opacity duration-1100 ease-glide",
            isSea ? "opacity-100" : "opacity-0",
          )}
        />

        {/* Marka jalan aspal */}
        <div
          className={cn(
            "absolute inset-x-0 top-[46%] h-1 bg-[linear-gradient(90deg,var(--color-cream)_50%,transparent_50%)] bg-size-[88px_100%] transition-[background-position,opacity] duration-1100 ease-glide",
            isSea ? "opacity-0" : "opacity-100",
          )}
          style={{ backgroundPosition: `${step * -ROAD_SHIFT}px 0` }}
        />

        {/* Lapisan gelombang ombak laut */}
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 overflow-hidden transition-opacity duration-1100 ease-glide",
            isSea ? "opacity-100" : "opacity-0",
          )}
        >
          <div
            className="absolute inset-x-0 top-[20%] h-5 bg-repeat-x transition-[background-position] duration-1100 ease-glide"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 140 20' preserveAspectRatio='none'%3E%3Cpath d='M0 10 Q 35 2 70 10 T 140 10' fill='none' stroke='%23bfe3e8' stroke-width='2.5' stroke-opacity='0.55' stroke-linecap='round'/%3E%3C/svg%3E")`,
              backgroundSize: "140px 20px",
              backgroundPosition: `${step * -(ROAD_SHIFT * 0.9)}px 0`,
            }}
          />
          <div
            className="absolute inset-x-0 top-[54%] h-5 bg-repeat-x transition-[background-position] duration-1100 ease-glide"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 20' preserveAspectRatio='none'%3E%3Cpath d='M0 10 Q 40 18 80 10 T 160 10' fill='none' stroke='%23ffffff' stroke-width='2' stroke-opacity='0.35' stroke-linecap='round'/%3E%3C/svg%3E")`,
              backgroundSize: "160px 20px",
              backgroundPosition: `${step * -(ROAD_SHIFT * 1.15)}px 0`,
            }}
          />
        </div>
      </div>

      {/* Papan nama destinasi */}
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
              className="rounded-xl border-3 border-white px-3.5 py-2 md:rounded-3xl md:border-[6px] md:px-8 md:pt-4 md:pb-6"
              style={{ backgroundColor: destination.colors.background, color: destination.colors.text }}
            >
              <p className="font-display text-2xl/[1.05] font-extrabold tracking-[-.045em] whitespace-nowrap sm:text-3xl/[1.05] md:text-[clamp(44px,5vw,80px)]/[1.05]">
                {t(destination.name)}
              </p>
            </div>
            <div className="flex h-26 w-1/2 justify-between sm:h-34 md:h-65 lg:h-[clamp(310px,23vw,370px)]">
              <span className="w-1 bg-white md:w-2" />
              <span className="w-1 bg-white md:w-2" />
            </div>
          </div>
        ))}
      </div>

      {/* Kendaraan lama keluar ke kiri saat berganti tipe */}
      {vehicleChanged && prevVehicle && (
        <div
          key={`leave-${step - 1}-${prevVehicle}`}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute left-1/2 w-(--car) -translate-x-[calc(50%+65vw)] opacity-0 transition-[translate,opacity] duration-900 ease-glide md:left-[72%] starting:-translate-x-1/2 starting:opacity-100",
            prev?.terrain === "sea" ? "bottom-[calc(var(--road)*.42)]" : "bottom-[calc(var(--road)*.3)]",
          )}
        >
          <VehicleSprite vehicle={prevVehicle} />
        </div>
      )}

      {/* Kendaraan aktif */}
      <div
        key={activeVehicle}
        className={cn(
          "absolute left-1/2 w-(--car) -translate-x-1/2 transition-[bottom,translate,opacity] duration-900 ease-glide md:left-[72%]",
          isSea ? "bottom-[calc(var(--road)*.42)]" : "bottom-[calc(var(--road)*.3)]",
          vehicleChanged && "starting:translate-x-[calc(-50%+35vw)] starting:opacity-0",
        )}
      >
        <div
          className={cn(
            "absolute inset-x-[6%] -bottom-[3%] h-[12%] rounded-full blur-md transition-colors duration-900",
            isSea ? "bg-[#bfe3e8]/40" : "bg-black/55",
          )}
        />
        <div ref={vehicleRef} className="relative">
          <VehicleSprite vehicle={activeVehicle} />
        </div>
      </div>
    </div>
  );
}
