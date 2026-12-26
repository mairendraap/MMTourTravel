"use client";

import { useEffect, useRef } from "react";
import { EditButton } from "@/features/admin/edit-button";
import { useContent } from "@/hooks/use-content";
import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { StarField } from "./star-field";

/** Satu bintang per ulasan. Dibatasi supaya halaman tetap ringan. */
const MAX_STARS = 60;

const text = {
  hint: loc(
    "Satu bintang untuk tiap ulasan. Ambil satu, lalu lempar.",
    "One star for every review. Grab one and throw it.",
  ),
  hintMany: loc("Ambil satu bintang, lalu lempar.", "Grab a star and throw it."),
  dropAgain: loc("Jatuhkan lagi", "Drop them again"),
  readMore: loc("Baca di Google Maps", "Read them on Google Maps"),
  source: loc(
    "Ulasan pelanggan di Google Maps",
    "Customer review on Google Maps, translated",
  ),
  decimal: loc(",", "."),
};

const starColor = (index: number) => {
  if (index % 9 === 4) return "var(--color-ocean)";
  if (index % 7 === 3) return "#ffffff";
  return "var(--color-sunrise)";
};

export function ReviewSection() {
  const { lang, t } = useLang();
  const { contact, review } = useContent();
  const { count } = review;
  const stars = Math.min(MAX_STARS, count);
  const [whole, decimal] = review.rating.split(",");
  const amount = count.toLocaleString(lang === "id" ? "id-ID" : "en-US");
  const title =
    lang === "id"
      ? `${amount} ulasan, ${count > MAX_STARS ? "nilai " + review.rating : `${amount} bintang`}`
      : `${amount} ${count === 1 ? "review" : "reviews"}, ${count > MAX_STARS ? "rated " + review.rating.replace(",", ".") : `${amount} ${count === 1 ? "star" : "stars"}`}`;
  const arenaRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<StarField | null>(null);

  useEffect(() => {
    if (!arenaRef.current) return;
    const field = new StarField(arenaRef.current);
    fieldRef.current = field;
    return () => field.destroy();
  }, [stars, review.rating]);

  const textLink = "link inline-flex min-h-11 items-center font-sans font-semibold";

  return (
    <div
      ref={arenaRef}
      className="relative h-175 overflow-hidden bg-cream md:h-[clamp(620px,54vw,820px)]"
    >
      <div className="px-gutter pointer-events-none relative z-2 grid gap-x-[clamp(32px,6vw,96px)] gap-y-6 pt-[clamp(48px,5vw,80px)] md:grid-cols-2">
        <div>
          <h2 className="mb-3 text-[clamp(28px,3.2vw,46px)]/[1.06] font-extrabold tracking-[-.035em]">
            {title}
          </h2>
          <p className="mb-3 max-w-[30em]">{count <= MAX_STARS ? t(text.hint) : t(text.hintMany)}</p>
          <div className="pointer-events-auto flex w-fit flex-wrap gap-x-6 gap-y-1">
            <button type="button" onClick={() => fieldRef.current?.drop()} className={textLink}>
              {t(text.dropAgain)}
            </button>
            <a href={contact.mapsUrl} target="_blank" rel="noopener" className={textLink}>
              {t(text.readMore)}
            </a>
          </div>
        </div>
        <figure>
          <blockquote className="font-display text-[clamp(22px,2.5vw,36px)]/[1.2] font-bold tracking-[-.025em] text-balance">
            “{t(review.quote)}”
          </blockquote>
          <figcaption className="mt-3">{t(text.source)}</figcaption>
          <EditButton target={{ section: "review", id: "utama" }} className="pointer-events-auto mt-4">
            Edit ulasan
          </EditButton>
        </figure>
      </div>

      <div
        data-score
        role="img"
        aria-label={`${whole}${t(text.decimal)}${decimal} / 5`}
        className="pointer-events-none absolute bottom-0 left-0 z-1 font-display text-[60vw]/[.94] font-extrabold tracking-[-.07em] whitespace-nowrap text-ocean select-none md:left-[max(clamp(8px,4vw,64px),calc(50vw-700px))] md:text-[clamp(210px,31vw,470px)]/[.94]"
      >
        <span data-glyph>{whole}</span>
        <span data-glyph>{t(text.decimal)}</span>
        <span data-glyph>{decimal}</span>
      </div>

      {Array.from({ length: stars }, (_, index) => (
        <svg
          key={index}
          data-star
          viewBox="0 0 100 112"
          aria-hidden="true"
          className="absolute top-0 left-0 z-3 cursor-grab touch-none opacity-0 will-change-transform active:cursor-grabbing"
        >
          <path
            fill={starColor(index)}
            d="M50 8c4 0 7 2 9 6l9 19c1 2 2 3 4 3l21 3c8 1 11 10 5 16L83 70c-1 1-2 3-1 5l3 20c2 8-6 14-13 10L54 95c-3-1-5-1-8 0l-18 10c-7 4-15-2-13-10l3-20c1-2 0-4-1-5L2 55c-6-6-3-15 5-16l21-3c2 0 3-1 4-3l9-19c2-4 5-6 9-6z"
          />
        </svg>
      ))}
    </div>
  );
}
