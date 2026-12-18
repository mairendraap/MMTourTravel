"use client";

import Image from "next/image";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import type { PackageId, TourPackage } from "@/types";

/** Letak dan ukuran kata besar, relatif terhadap lebar poster (cqw). */
export const posterWordClass: Record<PackageId, string> = {
  ijen: "top-[14%] text-[53cqw]",
  baluran: "top-[20%] text-[25.5cqw]",
  "pulau-merah": "top-[4.5%] text-[31cqw]",
  "dua-hari": "top-[19%] text-[33cqw]",
};

/** Bagian gambar yang terlihat saat poster menyempit (0 kiri, 1 kanan). */
export const posterFocus: Record<PackageId, number> = {
  ijen: 0.54,
  baluran: 0.43,
  "pulau-merah": 0.5,
  "dua-hari": 0.53,
};

interface Props {
  tour: TourPackage;
  sizes: string;
  /** Kelas gambar untuk poster satu lapis dan poster berlapis (pulau dari udara) */
  imageClassName: { single: string; layered: string };
  /** Tanpa ini, kata besarnya tidak ditampilkan */
  wordClassName?: string;
  decorative?: boolean;
}

/** Susunan poster: gambar belakang, kata besar, lalu potongan depan. */
export function PosterArt({ tour, sizes, imageClassName, wordClassName, decorative }: Props) {
  const { t } = useLang();
  const { poster, alt } = tour.images;
  const behind = poster.slice(0, -1);
  const front = poster[poster.length - 1];
  const imageClass = cn(
    "absolute max-w-none",
    behind.length ? imageClassName.layered : imageClassName.single,
  );

  return (
    <>
      {behind.map((image) => (
        <Image key={image.src} src={image} alt="" sizes={sizes} className={imageClass} />
      ))}
      {wordClassName && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-x-0 z-1 text-center font-display font-extrabold tracking-[-.06em] whitespace-pre",
            wordClassName,
            // Paling akhir: kelas ukuran teks di atas menghapus leading sebelumnya.
            "leading-[.8]",
          )}
        >
          {t(tour.posterWord)}
        </span>
      )}
      <Image src={front} alt={decorative ? "" : t(alt)} sizes={sizes} className={cn(imageClass, "z-2")} />
    </>
  );
}
