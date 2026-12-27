"use client";

import Image from "next/image";
import { gearArt } from "@/content/gear";
import { getTicketPackage } from "@/lib/content/site-content";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { loc } from "@/lib/localized";
import type { BookingMode, PackageId } from "@/types";
import { getBookingColors } from "./booking-theme";
import { PosterArt, posterWordColor } from "./poster-art";

const text = { gear: loc("Sewa\nalat", "Gear\nrental") };

interface PosterVariant {
  root: string;
  word: Record<string, string>;
  image: { single: string; layered: string };
  gearImage: string;
}

const variants: Record<"summary" | "pass", PosterVariant> = {
  /** Di ringkasan pesanan: mendatar */
  summary: {
    root: "h-72.5",
    word: {
      ijen: "top-[3%] text-[46cqw]",
      baluran: "top-[9%] text-[25cqw]",
      "pulau-merah": "top-[10%] text-[17cqw] whitespace-nowrap",
      "dua-hari": "top-[9%] text-[27cqw] whitespace-nowrap",
      "tiga-hari": "top-[9%] text-[27cqw] whitespace-nowrap",
    },
    image: {
      single: "-top-26 left-0 h-auto w-full",
      layered: "top-[21%] -left-[32%] h-auto w-[150%] -rotate-8",
    },
    gearImage: "right-[3%] -bottom-[6%] w-[44%]",
  },
  /** Di tiket jadi: tegak */
  pass: {
    root: "m-2.5 min-h-67.5 rounded-[10px] sm:min-h-85",
    word: {
      ijen: "top-[6%] text-[46cqw] sm:top-[12%]",
      baluran: "top-[19%] text-[25cqw]",
      "pulau-merah": "top-[8%] text-[29cqw]",
      "dua-hari": "top-[18%] text-[27cqw] whitespace-nowrap",
      "tiga-hari": "top-[18%] text-[27cqw] whitespace-nowrap",
    },
    image: {
      single: "-bottom-[38%] left-0 h-auto w-full sm:-bottom-[6%]",
      layered:
        "top-[30%] -left-[32%] h-auto w-[150%] -rotate-8 sm:top-[38%] sm:-left-[52%] sm:w-[190%]",
    },
    gearImage: "-right-[4%] -bottom-[4%] w-[46%] sm:w-[72%]",
  },
};

/** Gambar di tiket: poster paket wisata, atau tas gunung untuk sewa alat. */
interface Props {
  variant: keyof typeof variants;
  mode: BookingMode;
  packageId: PackageId;
}

export function TicketPoster({ variant, mode, packageId }: Props) {
  const { t } = useLang();
  const tour = getTicketPackage(packageId);
  const colors = mode === "gear" ? getBookingColors(mode, packageId) : tour.colors;
  const style = variants[variant];

  return (
    <div
      aria-hidden="true"
      className={cn(
        "@container relative isolate overflow-hidden transition-colors duration-600",
        style.root,
      )}
      style={{ backgroundColor: colors.background, color: mode === "gear" ? colors.posterWord : posterWordColor(tour) }}
    >
      {mode === "gear" ? (
        <>
          <span className="absolute top-[12%] left-[7%] font-display text-[26cqw] leading-[.8] font-extrabold tracking-[-.06em] whitespace-pre">
            {t(text.gear)}
          </span>
          <Image
            src={gearArt.backpack.image}
            alt=""
            sizes="300px"
            className={cn("absolute h-auto max-w-none", style.gearImage)}
          />
        </>
      ) : (
        <PosterArt
          tour={tour}
          sizes="600px"
          imageClassName={style.image}
          word={{ classes: style.word }}
          decorative
        />
      )}
    </div>
  );
}
