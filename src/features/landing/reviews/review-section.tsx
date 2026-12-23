"use client";

import { useEffect, useRef } from "react";
import { useContent } from "@/hooks/use-content";
import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { StarField } from "./star-field";

const STAR_COUNT = 34;

const text = {
  title: loc("34 ulasan, 34 bintang", "34 reviews, 34 stars"),
  hint: loc(
    "Satu bintang untuk tiap ulasan. Ambil satu, lalu lempar.",
    "One star for every review. Grab one and throw it.",
  ),
  dropAgain: loc("Jatuhkan lagi", "Drop them again"),
  readMore: loc("Baca di Google Maps", "Read them on Google Maps"),
  quote: loc(
    "“Driver amanah dan mobil bersih wangi.. jangan di ragukan lagi.”",
    "“Trustworthy driver and a clean, fresh car. No doubt about it.”",
  ),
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
  const { t } = useLang();
  const { contact } = useContent();
  const arenaRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<StarField | null>(null);

  useEffect(() => {
    if (!arenaRef.current) return;
    const field = new StarField(arenaRef.current);
    fieldRef.current = field;
    return () => field.destroy();
  }, []);

  const textLink = "link inline-flex min-h-11 items-center font-sans font-semibold";

  return (
    <div
      ref={arenaRef}
      className="relative h-175 overflow-hidden bg-cream md:h-[clamp(620px,54vw,820px)]"
    >
      <div className="px-gutter pointer-events-none relative z-2 grid gap-x-[clamp(32px,6vw,96px)] gap-y-6 pt-[clamp(48px,5vw,80px)] md:grid-cols-2">
        <div>
          <h2 className="mb-3 text-[clamp(28px,3.2vw,46px)]/[1.06] font-extrabold tracking-[-.035em]">
            {t(text.title)}
          </h2>
          <p className="mb-3 max-w-[30em]">{t(text.hint)}</p>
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
            {t(text.quote)}
          </blockquote>
          <figcaption className="mt-3">{t(text.source)}</figcaption>
        </figure>
      </div>

      <div
        data-score
        role="img"
        aria-label={`4${t(text.decimal)}9 / 5`}
        className="pointer-events-none absolute bottom-0 left-0 z-1 font-display text-[60vw]/[.94] font-extrabold tracking-[-.07em] whitespace-nowrap text-ocean select-none md:left-[max(clamp(8px,4vw,64px),calc(50vw-700px))] md:text-[clamp(210px,31vw,470px)]/[.94]"
      >
        <span data-glyph="4">4</span>
        <span data-glyph="comma">{t(text.decimal)}</span>
        <span data-glyph="9">9</span>
      </div>

      {Array.from({ length: STAR_COUNT }, (_, index) => (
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
