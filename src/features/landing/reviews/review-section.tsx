"use client";

import { useEffect, useRef, useState } from "react";
import type { GoogleReviewsPayload } from "@/app/api/reviews/route";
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
  dropAgain: loc("Animasikan bintang", "Animate stars"),
  readMore: loc("Baca di Google Maps", "Read them on Google Maps"),
  source: loc("Ulasan Google Maps", "Google Maps Reviews"),
  viewAll: loc("Lihat semua", "View all"),
  decimal: loc(",", "."),
};

const starColor = (index: number) => {
  if (index % 9 === 4) return "var(--color-ocean)";
  if (index % 7 === 3) return "#ffffff";
  return "var(--color-sunrise)";
};

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 shrink-0">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function ReviewSection() {
  const { lang, t } = useLang();
  const { contact, review } = useContent();
  const targetUrl = review.widgetUrl || contact.mapsUrl;

  const [live, setLive] = useState<GoogleReviewsPayload | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/reviews?url=${encodeURIComponent(targetUrl)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: GoogleReviewsPayload | null) => {
        if (!cancelled && data) setLive(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [targetUrl]);

  const count = live?.count ?? review.count;
  const rating = live?.rating ?? review.rating;
  const stars = Math.min(MAX_STARS, count);
  const [whole, decimal] = rating.split(",");
  const amount = count.toLocaleString(lang === "id" ? "id-ID" : "en-US");
  const title =
    lang === "id"
      ? `${amount} ulasan, ${count > MAX_STARS ? "nilai " + rating : `${amount} bintang`}`
      : `${amount} ${count === 1 ? "review" : "reviews"}, ${count > MAX_STARS ? "rated " + rating.replace(",", ".") : `${amount} ${count === 1 ? "star" : "stars"}`}`;

  const arenaRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<StarField | null>(null);

  useEffect(() => {
    if (!arenaRef.current) return;
    const field = new StarField(arenaRef.current);
    fieldRef.current = field;
    return () => field.destroy();
  }, [stars, rating]);

  const textLink = "link inline-flex min-h-9 items-center font-sans text-sm font-semibold md:min-h-11 md:text-base";
  const topReview = live?.reviews?.[0];

  return (
    <div
      ref={arenaRef}
      className="relative h-140 overflow-hidden bg-cream sm:h-150 md:h-[clamp(620px,54vw,820px)]"
    >
      <div className="px-gutter pointer-events-none relative z-2 grid gap-x-[clamp(24px,6vw,96px)] gap-y-4 pt-8 md:grid-cols-2 md:gap-y-6 md:pt-[clamp(48px,5vw,80px)]">
        <div>
          <h2 className="mb-2 text-2xl/[1.08] font-extrabold tracking-[-.035em] md:mb-3 md:text-[clamp(28px,3.2vw,46px)]/[1.06]">
            {title}
          </h2>
          <p className="mb-2 max-w-[30em] text-sm md:mb-3 md:text-base">
            {count <= MAX_STARS ? t(text.hint) : t(text.hintMany)}
          </p>
          <div className="pointer-events-auto flex w-fit flex-wrap gap-x-5 gap-y-1">
            <button type="button" onClick={() => fieldRef.current?.drop()} className={textLink}>
              {t(text.dropAgain)}
            </button>
            <a href={targetUrl} target="_blank" rel="noopener noreferrer" className={textLink}>
              {t(text.readMore)}
            </a>
          </div>
        </div>

        <div className="pointer-events-auto">
          {live?.mode === "iframe" ? (
            <iframe
              src={live.widgetUrl}
              title={t(text.source)}
              loading="lazy"
              className="h-44 w-full rounded-2xl border border-ocean/15 bg-white shadow-sm md:h-68"
            />
          ) : (
            <div className="rounded-2xl border border-ocean/15 bg-white/95 p-3.5 text-ink shadow-sm backdrop-blur-xs md:p-5">
              <div className="flex items-center justify-between gap-3 border-b border-line pb-2.5 md:pb-3">
                <div className="flex items-center gap-2.5">
                  <GoogleMark />
                  <div>
                    <p className="font-display text-xs font-extrabold text-ink md:text-sm">{t(text.source)}</p>
                    <p className="flex items-center gap-1.5 text-xs text-slate">
                      <span className="font-bold text-ink">{whole}{t(text.decimal)}{decimal}</span>
                      <span aria-hidden="true" className="tracking-tight text-sunrise">★★★★★</span>
                      <span>({amount})</span>
                    </p>
                  </div>
                </div>
                <a
                  href={targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link shrink-0 text-xs font-semibold text-ocean md:text-sm"
                >
                  {t(text.viewAll)}
                </a>
              </div>

              <blockquote className="mt-2.5 font-display text-sm/[1.45] font-bold tracking-[-.015em] text-ink md:mt-3.5 md:text-lg/[1.4]">
                “{topReview?.text ?? t(review.quote)}”
              </blockquote>
              <p className="mt-1.5 text-[11px] font-medium text-slate md:text-xs">
                — {topReview?.author ?? "Pelanggan Google Maps"}
                {topReview?.relativeTime ? ` · ${topReview.relativeTime}` : ""}
              </p>
            </div>
          )}

          <EditButton target={{ section: "review", id: "utama" }} className="mt-3">
            Atur link Google Review
          </EditButton>
        </div>
      </div>

      <div
        data-score
        role="img"
        aria-label={`${whole}${t(text.decimal)}${decimal} / 5`}
        className="pointer-events-none absolute bottom-0 left-0 z-1 font-display text-[38vw]/[.94] font-extrabold tracking-[-.07em] whitespace-nowrap text-ocean select-none md:left-[max(clamp(8px,4vw,64px),calc(50vw-700px))] md:text-[clamp(210px,31vw,470px)]/[.94]"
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
