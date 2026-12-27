"use client";

import Image, { type StaticImageData } from "next/image";
import savannaFront from "@/assets/images/hero/savanna-front.webp";
import sunriseFront from "@/assets/images/hero/sunrise-front.webp";
import sunsetFront from "@/assets/images/hero/sunset-front.webp";
import tabuhanIsland from "@/assets/images/packages/tabuhan-island.webp";
import tabuhanSea from "@/assets/images/packages/tabuhan-sea.webp";
import pulauMerah from "@/assets/images/scenery/pulau-merah.webp";
import { gearArt } from "@/content/gear";
import { cn } from "@/lib/cn";
import { useBookingStore } from "@/stores/booking-store";
import type { PackageId } from "@/types";

interface Piece {
  image: StaticImageData;
  className: string;
}

const island =
  "-right-35 -bottom-27.5 w-[86%] min-w-140 md:-right-[12%] md:-bottom-[16%] md:min-w-180";

const pieces: Record<string, Piece[]> = {
  ijen: [
    {
      image: sunriseFront,
      className: "-bottom-[6%] -left-37.5 w-full min-w-205 md:left-0 md:min-w-275",
    },
  ],
  baluran: [
    { image: savannaFront, className: "right-0 -bottom-[4%] w-[118%] min-w-225 md:min-w-300" },
  ],
  "pulau-merah": [
    {
      image: pulauMerah,
      className:
        "-bottom-55 -left-15 w-[146%] min-w-245 md:-bottom-[29%] md:left-0 md:min-w-325",
    },
  ],
  "dua-hari": [
    { image: tabuhanSea, className: island },
    { image: tabuhanIsland, className: island },
  ],
  "tiga-hari": [
    {
      image: sunsetFront,
      className: "-bottom-[6%] -left-37.5 w-full min-w-205 md:left-0 md:min-w-275",
    },
  ],
  gear: [
    {
      image: gearArt.tent.image,
      className: "right-[26%] bottom-10 w-[40%] min-w-67.5 md:right-[15%] md:bottom-[7%] md:min-w-82.5",
    },
    {
      image: gearArt.backpack.image,
      // Foto aslinya memuat sedikit tas lain di kanan bawah, jadi dipotong.
      className:
        "right-[3%] bottom-6 w-[15%] min-w-25 [clip-path:polygon(0_0,90%_0,90%_70%,86%_100%,0_100%)] md:bottom-[4%] md:min-w-30",
    },
    {
      image: gearArt.stove.image,
      className: "right-[80%] bottom-6 w-[10%] min-w-15 md:right-[49%] md:bottom-[4%] md:min-w-20",
    },
  ],
};

interface Props {
  className?: string;
  /** Tanpa ini, mengikuti pesanan yang sedang dibuat */
  place?: PackageId;
}

/** Pemandangan di dasar halaman. Berganti sesuai tujuan. */
export function Scenery({ className, place }: Props) {
  const mode = useBookingStore((state) => state.mode);
  const packageId = useBookingStore((state) => state.packageId);
  const scene = place ?? (mode === "gear" ? "gear" : packageId);

  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", className)}>
      {scene === "gear" && (
        <div className="absolute inset-x-0 bottom-0 h-27.5 bg-forest md:h-[17%]" />
      )}
      {/* Paket buatan admin memakai pemandangan gunung. */}
      {(pieces[scene] ?? pieces.ijen).map((piece) => (
        <Image
          key={`${scene}-${piece.image.src}`}
          src={piece.image}
          alt=""
          sizes={scene === "gear" ? "600px" : "(max-width: 860px) 1000px, 120vw"}
          loading="eager"
          className={cn("absolute h-auto max-w-none animate-scene-rise", piece.className)}
        />
      ))}
    </div>
  );
}
