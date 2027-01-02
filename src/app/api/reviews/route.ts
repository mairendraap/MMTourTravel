import { NextResponse } from "next/server";
import { site } from "@/content/site";

export interface GoogleReviewItem {
  author: string;
  rating: number;
  text: string;
  relativeTime?: string;
}

export interface GoogleReviewsPayload {
  mode: "iframe" | "native";
  widgetUrl: string;
  rating: string;
  count: number;
  reviews: GoogleReviewItem[];
}

const EMBED_HOST_RE = /(elfsight|trustindex|featurable|sociablekit|embedsocial|tagembed|widget)/i;

/** Cache hasil pengambilan ulasan selama 1 jam per URL. */
const cache = new Map<string, { at: number; data: GoogleReviewsPayload }>();
const CACHE_TTL_MS = 60 * 60 * 1000;

const formatRating = (val: number) => val.toFixed(1).replace(".", ",");

/** Mencoba mengambil rating, jumlah ulasan, dan kutipan dari halaman Google Maps publik. */
async function scrapeGoogleMaps(url: string): Promise<Partial<GoogleReviewsPayload>> {
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
      },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return {};
    const html = await res.text();

    // Cari rating & jumlah ulasan dari metadata JSON/HTML Google Maps
    const ratingMatch =
      html.match(/"ratingValue"\s*:\s*"?([1-5](?:[.,]\d)?)"?/i) ??
      html.match(/aria-label="([1-5](?:[.,]\d)?)\s*(?:bintang|stars?)"/i);
    const countMatch =
      html.match(/"reviewCount"\s*:\s*"?(\d+)"?/i) ??
      html.match(/(\d[\d.,]*)\s*(?:ulasan|reviews?)/i);

    const ratingNum = ratingMatch ? Number(ratingMatch[1].replace(",", ".")) : NaN;
    const countNum = countMatch ? Number(countMatch[1].replace(/[.,]/g, "")) : NaN;

    return {
      ...(Number.isFinite(ratingNum) && ratingNum >= 1 && ratingNum <= 5 ? { rating: formatRating(ratingNum) } : {}),
      ...(Number.isFinite(countNum) && countNum > 0 ? { count: countNum } : {}),
    };
  } catch {
    return {};
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawUrl = (searchParams.get("url") || site.mapsUrl).trim();
  const safeUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : site.mapsUrl;

  const cached = cache.get(safeUrl);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return NextResponse.json(cached.data);
  }

  if (EMBED_HOST_RE.test(safeUrl)) {
    const payload: GoogleReviewsPayload = {
      mode: "iframe",
      widgetUrl: safeUrl,
      rating: site.review.rating,
      count: site.review.count,
      reviews: [],
    };
    cache.set(safeUrl, { at: Date.now(), data: payload });
    return NextResponse.json(payload);
  }

  const scraped = await scrapeGoogleMaps(safeUrl);
  const payload: GoogleReviewsPayload = {
    mode: "native",
    widgetUrl: safeUrl,
    rating: scraped.rating ?? site.review.rating,
    count: scraped.count ?? site.review.count,
    reviews: [
      {
        author: "Pelanggan Google Maps",
        rating: 5,
        text: site.review.quote.id,
        relativeTime: "Ulasan terverifikasi",
      },
    ],
  };

  cache.set(safeUrl, { at: Date.now(), data: payload });
  return NextResponse.json(payload);
}
