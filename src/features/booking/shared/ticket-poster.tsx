"use client";

import Image from "next/image";
import { getGearImage } from "@/content/gear";
import { getPackage } from "@/content/packages";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { loc } from "@/lib/localized";
import { useBookingStore } from "@/stores/booking-store";
import type { PackageId } from "@/types";
import { getBookingColors } from "./booking-theme";
import { PosterArt } from "./poster-art";

const text = { gear: loc("Sewa\nalat", "Gear\nrental") };

interface PosterVariant {
  root: string;
  word: Record<PackageId, string>;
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
      "dua-hari": "top-[9%] text-[29cqw]",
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
      "dua-hari": "top-[18%] text-[29cqw]",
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
export function TicketPoster({ variant }: { variant: keyof typeof variants }) {
  const { t } = useLang();
  const mode = useBookingStore((state) => state.mode);
  const packageId = useBookingStore((state) => state.packageId);
  const colors = getBookingColors(mode, packageId);
  const style = variants[variant];

  return (
    <div
      aria-hidden="true"
      className={cn(
        "@container relative isolate overflow-hidden transition-colors duration-600",
        style.root,
      )}
      style={{ backgroundColor: colors.background, color: colors.posterWord }}
    >
      {mode === "gear" ? (
        <>
          <span className="absolute top-[12%] left-[7%] font-display text-[26cqw] leading-[.8] font-extrabold tracking-[-.06em] whitespace-pre">
            {t(text.gear)}
          </span>
          <Image
            src={getGearImage("backpack")}
            alt=""
            sizes="300px"
            className={cn("absolute h-auto max-w-none", style.gearImage)}
          />
        </>
      ) : (
        <PosterArt
          tour={getPackage(packageId)}
          sizes="600px"
          imageClassName={style.image}
          wordClassName={style.word[packageId]}
          decorative
        />
      )}
    </div>
  );
}
