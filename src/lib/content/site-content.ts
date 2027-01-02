import { blankDestination, destinations, type Destination } from "@/content/destinations";
import { faq, type FaqEntry } from "@/content/faq";
import { toGearItem } from "@/content/gear";
import { blankPackage, defaultPackages } from "@/content/packages";
import { site } from "@/content/site";
import { loc } from "@/lib/localized";
import type { GearBundle, GearItem, Localized, PackageId, TourPackage } from "@/types";
import {
  contentSpecs,
  isListSection,
  isMediaUrl,
  LISTS,
  parseScheduleLine,
  type ContentRow,
  type ContentSection,
  type ContentSource,
  type ContentValues,
  type ListSection,
} from "./fields";

export interface SiteContact {
  whatsapp: { number: string; label: string };
  whatsappTrip: { number: string; label: string };
  email: string;
  address: string;
  mapsUrl: string;
  /** Nama di kolom tanda tangan nota sewa */
  signer: string;
}

/** Semua isi landing yang berasal dari backend: alat dari tab Catalog, sisanya dari tab Konten. */
export interface SiteContent {
  gear: GearItem[];
  bundles: GearBundle[];
  packages: TourPackage[];
  destinations: Destination[];
  faq: FaqEntry[];
  contact: SiteContact;
  /** Ringkasan ulasan. `rating` ditulis dengan koma, misalnya "4,9". */
  review: { count: number; rating: string; quote: Localized; widgetUrl: string };
  /** Rekening tujuan transfer yang diatur admin. Kosong berarti memakai .env.local. */
  bank: { bank: string; number: string; owner: string };
  /** Ringkasan perusahaan dan pengenalan Banyuwangi di bawah hero */
  summary: { eyebrow: Localized; title: Localized; body: Localized };
  /** Termasuk yang disembunyikan. Untuk admin dan untuk pesanan lama. */
  all: { package: TourPackage[]; bundle: GearBundle[]; destination: Destination[] };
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

/** ID yang ada di tab Konten untuk satu bagian, urut dari atas. */
const sectionIds = (rows: ContentRow[], section: ContentSection) => [
  ...new Set(
    rows.filter((row) => row[0].trim().toLowerCase() === contentSpecs[section].label.toLowerCase() && row[1].trim()).map((row) => row[1].trim()),
  ),
];

/** "4.9" atau "4,9" menjadi "4,9". Di luar 1 sampai 5 dianggap salah. */
export const cleanRating = (value: string) => {
  const rating = Number(value.trim().replace(",", "."));
  return rating >= 1 && rating <= 5 ? rating.toFixed(1).replace(".", ",") : null;
};

const blankBundle: Omit<GearBundle, "id"> = { name: loc("", ""), description: loc("", ""), pricePerDay: 0, saving: 0, stock: 1, cover: "" };

/** Status di isian "Tampil di web". Data bawaan yang dihapus tetap dicatat, supaya tidak muncul lagi. */
export const VISIBILITY = { shown: "Ya", hidden: "Tidak", deleted: "Dihapus" } as const;

/** Data bawaan yang belum dihapus, lalu data buatan admin sesuai urutan di sheet. */
function mergeList<T extends { id: string; hidden?: boolean }>(
  rows: ContentRow[],
  section: ListSection,
  defaults: T[],
  blank: (index: number) => Omit<T, "id" | "hidden">,
  fill: (item: T, entry: ReturnType<typeof reader>) => T,
): T[] {
  const added = sectionIds(rows, section).filter((id) => defaults.every((item) => item.id !== id));
  const items = [...defaults, ...added.map((id, index) => ({ ...blank(defaults.length + index), id }) as T)];
  return items.flatMap((item) => {
    const entry = reader(rows, section, item.id);
    const status = entry.plain("visible", VISIBILITY.shown).toLowerCase();
    if (status === VISIBILITY.deleted.toLowerCase()) return [];
    return [{ ...fill(item, entry), hidden: status === VISIBILITY.hidden.toLowerCase() }];
  });
}

/** Yang tampil ke pengunjung. Landing butuh minimal satu, jadi kalau semuanya disembunyikan yang pertama tetap tampil. */
const shown = <T extends { hidden?: boolean }>(items: T[], min: number) => {
  const visible = items.filter((item) => !item.hidden);
  return visible.length >= min ? visible : items.slice(0, min);
};

/** Menggabungkan nilai bawaan di `src/content` dengan perubahan admin. Dipakai di server dan browser. */
export function buildContent({ catalog, rows }: ContentSource): SiteContent {
  const contact = reader(rows, "contact", "utama");
  const review = reader(rows, "review", "utama");
  const bank = reader(rows, "bank", "utama");
  const summary = reader(rows, "summary", "utama");
  const number = contact.plain("whatsapp", "").replace(/\D/g, "") || site.whatsapp.number;
  const tripNumber = contact.plain("whatsappTrip", "").replace(/\D/g, "") || site.whatsappTrip.number;
  const mapsUrl = contact.plain("mapsUrl", site.mapsUrl);
  const questions = sectionIds(rows, "faq")
    .map((id) => {
      const entry = reader(rows, "faq", id);
      return { question: entry.text("question", loc("", "")), answer: entry.text("answer", loc("", "")) };
    })
    .filter((entry) => entry.question.id && entry.answer.id);

  const all: SiteContent["all"] = {
    package: mergeList<TourPackage>(rows, "package", defaultPackages, () => blankPackage, (tour, entry) => {
      const photo = entry.plain("photo", "");
      const cover = isMediaUrl(photo) ? photo : undefined;
      const name = entry.text("name", tour.name);
      const destination = entry.text("destination", tour.destination);
      return {
        ...tour,
        name,
        destination,
        farewell: destination.id === tour.destination.id ? tour.farewell : destination,
        posterWord: entry.text("posterWord", tour.posterWord),
        pricePerPerson: entry.number("price", tour.pricePerPerson),
        highlights: entry.phrase("highlights", tour.highlights),
        duration: entry.phrase("duration", tour.duration),
        days: Math.max(1, entry.number("days", tour.days)),
        itinerary: entry.schedule("itinerary", tour.itinerary),
        included: entry.text("included", tour.included),
        images: cover ? { ...tour.images, cover, photo: cover, alt: name } : tour.images,
      };
    }),
    bundle: mergeList<GearBundle>(rows, "bundle", [], () => blankBundle, (bundle, entry) => {
      const photo = entry.plain("photo", "");
      return {
        ...bundle,
        cover: isMediaUrl(photo) ? photo : "",
        name: entry.text("name", bundle.name),
        pricePerDay: entry.number("price", bundle.pricePerDay),
        saving: entry.number("saving", bundle.saving),
        stock: entry.number("stock", bundle.stock),
        description: entry.text("description", bundle.description),
      };
    }),
    destination: mergeList<Destination>(rows, "destination", destinations, blankDestination, (place, entry) => {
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
  };

  return {
    all,
    gear: catalog.map(toGearItem),
    packages: shown(all.package, LISTS.package.min),
    packagesEdited: sectionIds(rows, "package").length > 0,
    bundles: shown(all.bundle, LISTS.bundle.min),
    destinations: shown(all.destination, LISTS.destination.min),
    faq: questions.length > 0 ? questions : faq,
    contact: {
      whatsapp: { number, label: phoneLabel(number) },
      whatsappTrip: { number: tripNumber, label: phoneLabel(tripNumber) },
      email: contact.plain("email", site.email),
      address: contact.plain("address", site.address),
      mapsUrl: mapsUrl.startsWith("https://") ? mapsUrl : site.mapsUrl,
      signer: contact.plain("signer", site.signer),
    },
    review: {
      count: Math.max(1, review.number("count", site.review.count)),
      rating: cleanRating(review.plain("rating", "")) ?? site.review.rating,
      quote: review.text("quote", site.review.quote),
      widgetUrl: review.plain("widgetUrl", site.mapsUrl) || site.mapsUrl,
    },
    bank: { bank: bank.plain("bank", ""), number: bank.plain("number", ""), owner: bank.plain("owner", "") },
    summary: {
      eyebrow: summary.text("eyebrow", site.summary.eyebrow),
      title: summary.text("title", site.summary.title),
      body: summary.text("body", site.summary.body),
    },
  };
}

const plain = (value: string | number) => ({ id: String(value), en: "" });
const scheduleText = (itinerary: TourPackage["itinerary"], lang: "id" | "en") =>
  itinerary.map((stop) => `${stop.time} ${stop.activity[lang]}`).join("\n");

const visibility = (item: { hidden?: boolean }) => plain(item.hidden ? VISIBILITY.hidden : VISIBILITY.shown);
/** Angka 0 di data baru ditampilkan kosong, supaya admin mengisinya sendiri. */
const amount = (value: number) => plain(value || "");

/** Isi formulir edit untuk satu bagian. Untuk tanya jawab, `id` adalah urutannya. Tanpa `id` berarti data baru. */
export function contentValues(content: SiteContent, section: ContentSection, id?: string): ContentValues {
  if (id === undefined && isListSection(section)) {
    const empty = Object.fromEntries(contentSpecs[section].fields.map((field) => [field.key, loc("", "")]));
    return { ...empty, visible: plain(VISIBILITY.shown), ...(section === "package" && { days: plain(1) }), ...(section === "bundle" && { stock: plain(1), saving: plain(0) }) };
  }
  switch (section) {
    case "package": {
      const tour = getFrom(content.all.package, id);
      return {
        visible: visibility(tour),
        photo: plain(tour.images.cover ?? ""),
        posterWord: loc(tour.posterWord.id.replace("\n", " "), tour.posterWord.en.replace("\n", " ")),
        destination: tour.destination,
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
      const bundle = getFrom(content.all.bundle, id);
      return {
        visible: visibility(bundle),
        photo: plain(bundle.cover),
        name: bundle.name,
        price: plain(bundle.pricePerDay),
        saving: plain(bundle.saving),
        stock: plain(bundle.stock),
        description: bundle.description,
      };
    }
    case "destination": {
      const place = getFrom(content.all.destination, id);
      return {
        visible: visibility(place),
        photo: plain(typeof place.photo === "string" ? place.photo : ""),
        name: place.name,
        headline: place.headline,
        story: place.story,
        tip: place.tip,
        distance: amount(place.distanceKm),
      };
    }
    case "faq":
      return { ...(content.faq[Number(id)] ?? { question: loc("", ""), answer: loc("", "") }) };
    case "contact":
      return {
        whatsapp: plain(content.contact.whatsapp.number),
        whatsappTrip: plain(content.contact.whatsappTrip.number),
        email: plain(content.contact.email),
        address: plain(content.contact.address),
        mapsUrl: plain(content.contact.mapsUrl),
        signer: plain(content.contact.signer),
      };
    case "review":
      return { widgetUrl: plain(content.review.widgetUrl) };
    case "bank":
      return { bank: plain(content.bank.bank), number: plain(content.bank.number), owner: plain(content.bank.owner) };
    case "summary":
      return {
        eyebrow: content.summary.eyebrow,
        title: content.summary.title,
        body: content.summary.body,
      };
  }
}

const getFrom = <T extends { id: string }>(items: T[], id: string | undefined) => {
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

/** Paket yang masih bisa dipesan pengunjung. */
export const isPackageId = (id: unknown, content = getContent()): id is PackageId => content.packages.some((item) => item.id === id);

/** Paket untuk ditampilkan. Paket yang sudah dihapus diganti paket pertama, supaya halaman tetap terbuka. */
export const getPackage = (id: PackageId): TourPackage => {
  const { all, packages } = getContent();
  return all.package.find((item) => item.id === id) ?? packages[0];
};

/** Paket untuk tiket pesanan. Pesanan lama yang paketnya sudah dihapus memakai poster polos, bukan poster paket lain. */
export const getTicketPackage = (id: PackageId): TourPackage => getContent().all.package.find((item) => item.id === id) ?? { ...blankPackage, id };
