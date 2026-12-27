"use client";

import Image from "next/image";
import { defaultPackages } from "@/content/packages";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import type { Lang, PackageId, TourPackage } from "@/types";

/** Letak dan ukuran kata besar bawaan, relatif terhadap lebar poster (cqw). */
const builtInWord: Record<string, string> = {
  ijen: "top-[14%] text-[53cqw]",
  baluran: "top-[20%] text-[25.5cqw]",
  "pulau-merah": "top-[4.5%] text-[31cqw]",
  "dua-hari": "top-[19%] text-[31cqw]",
  "tiga-hari": "top-[19%] text-[31cqw]",
};
const builtInText = new Map(defaultPackages.map((tour) => [tour.id, tour.posterWord]));

/** Kata yang diganti admin dan terlalu panjang dipecah di spasi pertama. */
const breakWord = (word: string) => (word.length > 8 ? word.replace(" ", "\n") : word);

/** Kata besar di poster. Yang bawaan memakai ukuran yang sudah diatur, yang diganti admin dihitung dari panjangnya. */
export function posterWord(tour: TourPackage, lang: Lang, classes: Record<string, string> = builtInWord) {
  const original = builtInText.get(tour.id)?.[lang];
  const word = tour.posterWord[lang];
  if (original && word.replace(/\s/g, " ") === original.replace(/\s/g, " ")) return { word: original, className: classes[tour.id] };
  const lines = breakWord(word);
  const longest = Math.max(...lines.split("\n").map((line) => line.length));
  return { word: lines, className: "top-[12%]", style: { fontSize: `${Math.min(46, 168 / longest).toFixed(1)}cqw` } };
}

/** Bagian gambar yang terlihat saat poster menyempit (0 kiri, 1 kanan). */
export const posterFocus = (id: PackageId) => ({ ijen: 0.54, baluran: 0.43, "dua-hari": 0.53 })[id] ?? 0.5;

/** Warna kata di poster. Di atas foto admin selalu putih, karena warnanya tidak bisa ditebak. */
export const posterWordColor = (tour: TourPackage) => (tour.images.cover ? "#ffffff" : tour.colors.posterWord);

interface Props {
  tour: TourPackage;
  sizes: string;
  /** Kelas gambar untuk poster satu lapis dan poster berlapis (pulau dari udara) */
  imageClassName: { single: string; layered: string };
  /** Kata besarnya. Tanpa ini tidak ditampilkan. */
  word?: { className?: string; classes?: Record<string, string> };
  decorative?: boolean;
}

/** Susunan poster: gambar belakang, kata besar, lalu potongan depan. */
export function PosterArt({ tour, sizes, imageClassName, word, decorative }: Props) {
  const { lang, t } = useLang();
  const { poster, cover, alt } = tour.images;
  const title = word && posterWord(tour, lang, word.classes);
  const behind = poster.slice(0, -1);
  const front = poster[poster.length - 1];
  const fullBleed = !cover && !behind.length && front?.src.endsWith(".jpg");
  const imageClass = cn(
    "absolute max-w-none",
    fullBleed ? "inset-0 size-full object-cover object-center" : behind.length ? imageClassName.layered : imageClassName.single,
  );

  return (
    <>
      {cover && (
        <>
          <Image src={cover} alt={decorative ? "" : t(alt)} fill sizes={sizes} className="object-cover" />
          {/* Foto digelapkan sedikit supaya tulisannya selalu terbaca. */}
          <span aria-hidden="true" className="absolute inset-0 bg-linear-to-b from-ink/65 via-ink/25 to-ink/25" />
        </>
      )}
      {!cover && behind.map((image) => (
        <Image key={image.src} src={image} alt="" sizes={sizes} className={imageClass} />
      ))}
      {title && (
        <span
          aria-hidden="true"
          style={title.style}
          className={cn(
            "absolute inset-x-0 z-1 text-center font-display font-extrabold tracking-[-.06em] whitespace-pre",
            title.className,
            word.className,
            // Paling akhir: kelas ukuran teks di atas menghapus leading sebelumnya.
            "leading-[.8]",
          )}
        >
          {title.word}
        </span>
      )}
      {!cover && front && (
        <>
          <Image src={front} alt={decorative ? "" : t(alt)} sizes={sizes} className={cn(imageClass, !fullBleed && "z-2")} />
          {fullBleed && (
            <span aria-hidden="true" className="absolute inset-0 bg-linear-to-b from-ink/60 via-ink/20 to-ink/25" />
          )}
        </>
      )}
    </>
  );
}
