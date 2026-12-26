import { cleanPhone, cleanText } from "@/lib/clean-text";
import { contentSpecs, isMediaUrl, parseScheduleLine, type ContentField, type ContentSection, type ContentValues } from "./fields";
import { cleanRating, VISIBILITY } from "./site-content";

/** Kesalahan isian yang ditampilkan ke admin. */
export class ContentInputError extends Error {}

/** Baris Indonesia dan Inggris berpasangan. Kegiatan Inggris yang kosong memakai teks Indonesia. */
function cleanSchedule(indonesian: unknown, english: unknown, max: number) {
  const englishLines = String(english ?? "").split("\n");
  const stops = String(indonesian ?? "")
    .split("\n")
    .map((line, index) => ({ line, english: englishLines[index] ?? "" }))
    .filter(({ line }) => line.trim())
    .slice(0, 20)
    .map(({ line, english: englishLine }) => {
      const stop = parseScheduleLine(line);
      const activity = cleanText(stop?.activity, max);
      if (!stop || !activity || Number(stop.time.slice(0, 2)) > 23 || Number(stop.time.slice(3)) > 59) {
        throw new ContentInputError("Jadwal belum lengkap. Isi jam (contoh 05.15) dan kegiatannya.");
      }
      return { time: stop.time, id: activity, en: cleanText(parseScheduleLine(englishLine)?.activity, max) || activity };
    });
  if (stops.length === 0) throw new ContentInputError("Isi minimal satu jadwal.");
  const lines = (lang: "id" | "en") => stops.map((stop) => `${stop.time} ${stop[lang]}`).join("\n");
  return { id: lines("id"), en: lines("en") };
}

function cleanField(field: ContentField, value: { id?: unknown; en?: unknown } | undefined) {
  const { kind, label, max, min = 0 } = field;
  const id = value?.id;
  switch (kind) {
    case "photo": {
      const url = String(id ?? "");
      if (url && !isMediaUrl(url)) throw new ContentInputError("Foto tidak valid. Unggah ulang fotonya.");
      return { id: url, en: "" };
    }
    case "number":
    case "rupiah": {
      const number = Number(id);
      if (String(id ?? "").trim() === "" || !Number.isInteger(number) || number < min || number > max) {
        throw new ContentInputError(`${label}: isi angka ${min.toLocaleString("id-ID")} sampai ${max.toLocaleString("id-ID")}.`);
      }
      return { id: String(number), en: "" };
    }
    case "phone": {
      const phone = cleanPhone(id).replace(/^0/, "62");
      if (!/^62\d{8,13}$/.test(phone)) throw new ContentInputError(`${label} belum benar. Contoh: 0856 4231 0000.`);
      return { id: phone, en: "" };
    }
    case "email": {
      const email = cleanText(id, max);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ContentInputError(`${label} belum benar.`);
      return { id: email, en: "" };
    }
    case "url": {
      const url = URL.parse(String(id ?? "").trim());
      if (url?.protocol !== "https:" || url.href.length > max) throw new ContentInputError(`${label} harus diawali https://`);
      return { id: url.href, en: "" };
    }
    case "visible":
      return { id: id === VISIBILITY.hidden ? VISIBILITY.hidden : VISIBILITY.shown, en: "" };
    case "rating": {
      const rating = cleanRating(String(id ?? ""));
      if (!rating) throw new ContentInputError(`${label}: isi 1,0 sampai 5,0.`);
      return { id: rating, en: "" };
    }
    case "account": {
      const account = String(id ?? "").replace(/[^\d -]/g, "").trim().slice(0, max);
      if (account.replace(/\D/g, "").length < 6) throw new ContentInputError(`${label} belum benar.`);
      return { id: account, en: "" };
    }
    case "schedule":
      return cleanSchedule(id, value?.en, max);
    default: {
      const text = cleanText(id, max);
      if (!text) throw new ContentInputError(`${label} wajib diisi.`);
      return { id: text, en: kind === "plain" ? "" : cleanText(value?.en, max) };
    }
  }
}

/** Memeriksa dan merapikan isian dari formulir. Isian yang tidak dikenal dibuang. */
export const cleanContent = (section: ContentSection, values: unknown): ContentValues => {
  const input = (values && typeof values === "object" ? values : {}) as Record<string, { id?: unknown; en?: unknown }>;
  return Object.fromEntries(contentSpecs[section].fields.map((field) => [field.key, cleanField(field, input[field.key])]));
};
