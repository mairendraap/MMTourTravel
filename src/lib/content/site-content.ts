import { destinations, type Destination } from "@/content/destinations";
import { faq, type FaqEntry } from "@/content/faq";
import { defaultBundles, toGearItem } from "@/content/gear";
import { defaultPackages } from "@/content/packages";
import { site } from "@/content/site";
import { loc } from "@/lib/localized";
import type { GearBundle, GearItem, Localized, PackageId, TourPackage } from "@/types";
import {
  contentSpecs,
  isMediaUrl,
  parseScheduleLine,
  type ContentRow,
  type ContentSection,
  type ContentSource,
  type ContentValues,
} from "./fields";

export interface SiteContact {
  whatsapp: { number: string; label: string };
  email: string;
  address: string;
  mapsUrl: string;
}

/** Semua isi landing yang berasal dari backend: alat dari tab Catalog, sisanya dari tab Konten. */
export interface SiteContent {
  gear: GearItem[];
  bundles: GearBundle[];
  packages: TourPackage[];
  destinations: Destination[];
  faq: FaqEntry[];
  contact: SiteContact;
  /** false selama harga dan jadwal paket masih contoh dari kode */
  packagesEdited: boolean;
}

/** 6285642310000 menjadi +62 856-4231-0000 */
const phoneLabel = (number: string) =>
  number.replace(/^(\d{2})(\d{3})(\d{4})(\d+)$/, "+$1 $2-$3-$4");

/** Isi satu bagian di tab Konten. Isian yang kosong atau salah tulis memakai nilai bawaan. */
const reader = (rows: ContentRow[], section: ContentSection, id: string) => {
  const spec = contentSpecs[section];
  const find = (key: string) => {
    const label = spec.fields.find((field) => field.key === key)?.label.toLowerCase();
    const row = rows.find(
      (entry) =>
        entry[0].trim().toLowerCase() === spec.label.toLowerCase() &&
        entry[1].trim() === id &&
        entry[2].trim().toLowerCase() === label,
    );
    return { id: row?.[3].trim() ?? "", en: row?.[4].trim() ?? "" };
  };
  /** Inggris yang kosong memakai teks Indonesia. */
  const text = (key: string, fallback: Localized): Localized => {
    const value = find(key);
    return value.id ? loc(value.id, value.en || value.id) : fallback;
  };
  return {
    text,
    phrase: (key: string, fallback: Localized) => {
      const value = text(key, fallback);
      return loc(value.id.replace(/\.+$/, ""), value.en.replace(/\.+$/, ""));
    },
    plain: (key: string, fallback: string) => find(key).id || fallback,
    number: (key: string, fallback: number) => {
      const digits = find(key).id.replace(/\D/g, "");
      return digits ? Number(digits) : fallback;
    },
    schedule: (key: string, fallback: TourPackage["itinerary"]) => {
      const value = find(key);
      const english = value.en.split("\n").map(parseScheduleLine);
      const stops = value.id.split("\n").flatMap((line, index) => {
        const stop = parseScheduleLine(line);
        return stop ? [{ time: stop.time, activity: loc(stop.activity, english[index]?.activity ?? stop.activity) }] : [];
      });
      return stops.length > 0 ? stops : fallback;
    },
  };
};

const hasRows = (rows: ContentRow[], section: ContentSection) =>
  rows.some((row) => row[0].trim().toLowerCase() === contentSpecs[section].label.toLowerCase());

const faqIds = (rows: ContentRow[]) => [
  ...new Set(rows.filter((row) => row[0].trim().toLowerCase() === contentSpecs.faq.label.toLowerCase()).map((row) => row[1].trim())),
];

/** Menggabungkan nilai bawaan di `src/content` dengan perubahan admin. Dipakai di server dan browser. */
export function buildContent({ catalog, rows }: ContentSource): SiteContent {
  const contact = reader(rows, "contact", "utama");
  const number = contact.plain("whatsapp", "").replace(/\D/g, "") || site.whatsapp.number;
  const mapsUrl = contact.plain("mapsUrl", site.mapsUrl);
  const questions = faqIds(rows)
    .map((id) => {
      const entry = reader(rows, "faq", id);
      return { question: entry.text("question", loc("", "")), answer: entry.text("answer", loc("", "")) };
    })
    .filter((entry) => entry.question.id && entry.answer.id);

  return {
    gear: catalog.map(toGearItem),
    packages: defaultPackages.map((tour) => {
      const entry = reader(rows, "package", tour.id);
      return {
        ...tour,
        name: entry.text("name", tour.name),
        pricePerPerson: entry.number("price", tour.pricePerPerson),
        highlights: entry.phrase("highlights", tour.highlights),
        duration: entry.phrase("duration", tour.duration),
        days: Math.max(1, entry.number("days", tour.days)),
        itinerary: entry.schedule("itinerary", tour.itinerary),
        included: entry.text("included", tour.included),
      };
    }),
    packagesEdited: hasRows(rows, "package"),
    bundles: defaultBundles.map((bundle) => {
      const entry = reader(rows, "bundle", bundle.id);
      return {
        ...bundle,
        name: entry.text("name", bundle.name),
        pricePerDay: entry.number("price", bundle.pricePerDay),
        saving: entry.number("saving", bundle.saving),
        stock: entry.number("stock", bundle.stock),
        description: entry.text("description", bundle.description),
      };
    }),
    destinations: destinations.map((place) => {
      const entry = reader(rows, "destination", place.id);
      const photo = entry.plain("photo", "");
      return {
        ...place,
        // Foto admin bisa berupa apa saja, jadi dipotong dari tengah.
        ...(isMediaUrl(photo) && { photo, focus: "50% 50%", alt: entry.text("name", place.name) }),
        name: entry.text("name", place.name),
        headline: entry.text("headline", place.headline),
        story: entry.text("story", place.story),
        tip: entry.text("tip", place.tip),
        distanceKm: entry.number("distance", place.distanceKm),
      };
    }),
    faq: questions.length > 0 ? questions : faq,
    contact: {
      whatsapp: { number, label: phoneLabel(number) },
      email: contact.plain("email", site.email),
      address: contact.plain("address", site.address),
      mapsUrl: mapsUrl.startsWith("https://") ? mapsUrl : site.mapsUrl,
    },
  };
}

const plain = (value: string | number) => ({ id: String(value), en: "" });
const scheduleText = (itinerary: TourPackage["itinerary"], lang: "id" | "en") =>
  itinerary.map((stop) => `${stop.time} ${stop.activity[lang]}`).join("\n");

/** Isi formulir edit untuk satu bagian. Untuk tanya jawab, `id` adalah urutannya. */
export function contentValues(content: SiteContent, section: ContentSection, id: string): ContentValues {
  switch (section) {
    case "package": {
      const tour = getFrom(content.packages, id);
      return {
        name: tour.name,
        price: plain(tour.pricePerPerson),
        highlights: tour.highlights,
        duration: tour.duration,
        days: plain(tour.days),
        itinerary: { id: scheduleText(tour.itinerary, "id"), en: scheduleText(tour.itinerary, "en") },
        included: tour.included,
      };
    }
    case "bundle": {
      const bundle = getFrom(content.bundles, id);
      return {
        name: bundle.name,
        price: plain(bundle.pricePerDay),
        saving: plain(bundle.saving),
        stock: plain(bundle.stock),
        description: bundle.description,
      };
    }
    case "destination": {
      const place = getFrom(content.destinations, id);
      return {
        photo: plain(typeof place.photo === "string" ? place.photo : ""),
        name: place.name,
        headline: place.headline,
        story: place.story,
        tip: place.tip,
        distance: plain(place.distanceKm),
      };
    }
    case "faq":
      return { ...(content.faq[Number(id)] ?? { question: loc("", ""), answer: loc("", "") }) };
    case "contact":
      return {
        whatsapp: plain(content.contact.whatsapp.number),
        email: plain(content.contact.email),
        address: plain(content.contact.address),
        mapsUrl: plain(content.contact.mapsUrl),
      };
  }
}

const getFrom = <T extends { id: string }>(items: T[], id: string) => {
  const item = items.find((entry) => entry.id === id);
  if (!item) throw new Error(`Data tidak dikenal: ${id}`);
  return item;
};

/**
 * Isi yang sedang tampil, untuk fungsi di luar komponen (store, hitungan harga, tautan WhatsApp).
 * Diisi ContentProvider. Di dalam komponen pakai `useContent()`. Di route API pakai `readSiteContent()`.
 */
let current: SiteContent | null = null;
export const getContent = () => (current ??= buildContent({ catalog: [], rows: [] }));
export const setContent = (content: SiteContent) => {
  current = content;
};

export const findPackage = (packages: TourPackage[], id: PackageId) =>
  packages.find((item) => item.id === id) ?? packages[0];

export const getPackage = (id: PackageId) => findPackage(getContent().packages, id);
