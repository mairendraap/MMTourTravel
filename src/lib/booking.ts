import { getGear, getGearKind } from "@/lib/gear";
import { getPackage } from "@/lib/content/site-content";
import { formatDate, formatDayMonth } from "@/lib/date";
import { formatDays, formatPeople, formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";
import type { BookingDraft, Contact, GearId, Lang } from "@/types";

export const LIMITS = {
  people: { min: 2, max: 30 },
  days: { min: 1, max: 14 },
};

export interface LabelledValue {
  label: string;
  value: string;
}

const gearRentalTitle = loc("Sewa alat hiking", "Gear rental");

export const isIncludedInPackage = (
  booking: Pick<BookingDraft, "mode" | "packageId">,
  id: GearId,
) => {
  if (booking.mode !== "tour") return false;
  const kind = getGearKind(id);
  return kind !== undefined && getPackage(booking.packageId).includedGear.includes(kind);
};

/** Semua angka dan teks ringkasan pesanan dihitung di satu tempat ini. */
export const summarizeBooking = (booking: BookingDraft, lang: Lang) => {
  const isGear = booking.mode === "gear";
  const tour = getPackage(booking.packageId);

  const gearLines = (Object.keys(booking.cart) as GearId[])
    .filter((id) => !isIncludedInPackage(booking, id))
    .map((id) => {
      const gear = getGear(id);
      const quantity = booking.cart[id] ?? 0;
      return {
        id,
        label: `${quantity}× ${gear.name[lang]}`,
        quantity,
        perDay: gear.pricePerDay * quantity,
      };
    });

  const gearPerDay = gearLines.reduce((sum, line) => sum + line.perDay, 0);
  const gearCount = gearLines.reduce((sum, line) => sum + line.quantity, 0);
  const rentalDays = isGear ? booking.days : tour.days;
  const gearTotal = gearPerDay * rentalDays;
  const tourTotal = isGear ? 0 : tour.pricePerPerson * booking.people;
  const rentalLabel = formatDays(rentalDays, lang);
  const amountLabel = isGear
    ? formatDays(booking.days, lang)
    : formatPeople(booking.people, lang);

  const costLines: LabelledValue[] = [
    ...(isGear
      ? []
      : [
          {
            label: `${formatRupiah(tour.pricePerPerson)} × ${amountLabel}`,
            value: formatRupiah(tourTotal),
          },
        ]),
    ...gearLines.map((line) => ({
      label: `${line.label}, ${rentalLabel}`,
      value: formatRupiah(line.perDay * rentalDays),
    })),
  ];

  return {
    isGear,
    tour,
    title: isGear ? gearRentalTitle[lang] : tour.name[lang],
    when: booking.date
      ? `${formatDayMonth(booking.date, lang)} ${booking.date.slice(0, 4)}, ${amountLabel}`
      : amountLabel,
    amountLabel,
    gearCount,
    gearPerDay,
    gearNames: gearLines.map((line) => line.label).join(", "),
    costLines,
    total: tourTotal + gearTotal,
  };
};

export type BookingSummary = ReturnType<typeof summarizeBooking>;

export type BookingError = "name" | "phone" | "email" | "gear";

/** Urutannya menentukan kolom mana yang difokuskan lebih dulu. */
export const validateBooking = (booking: BookingDraft): BookingError[] => {
  const errors = validateContact(booking.contact) as BookingError[];
  if (booking.mode === "gear" && Object.keys(booking.cart).length === 0)
    errors.push("gear");
  return errors;
};

export const validateContact = ({ name, phone, email }: Contact) => {
  const errors: ("name" | "phone" | "email")[] = [];
  if (!name.trim()) errors.push("name");
  if (phone.replace(/\D/g, "").length < 9) errors.push("phone");
  if (email && !/^\S+@\S+\.\S+$/.test(email)) errors.push("email");
  return errors;
};

const messageText = {
  greeting: loc(
    "Halo MM Tour Banyuwangi, saya ingin memesan:",
    "Hello MM Tour Banyuwangi, I would like to book:",
  ),
  closing: loc(
    "Mohon konfirmasinya. Terima kasih.",
    "Please confirm. Thank you.",
  ),
  code: loc("Kode", "Code"),
  booking: loc("Paket", "Booking"),
  date: loc("Tanggal", "Date"),
  duration: loc("Lama sewa", "Duration"),
  people: loc("Peserta", "People"),
  gear: loc("Alat", "Gear"),
  name: loc("Nama", "Name"),
  pickup: loc("Jemput di", "Pick-up"),
  notes: loc("Catatan", "Notes"),
};

/** Isi pesan WhatsApp, dipakai untuk pratinjau dan untuk tautannya. Kode booking kosong tidak ditulis. */
export const buildBookingMessage = (booking: BookingDraft, lang: Lang, code = "") => {
  const summary = summarizeBooking(booking, lang);
  const { contact } = booking;
  const line = (key: keyof typeof messageText, value: string) => ({
    label: messageText[key][lang],
    value,
  });

  const lines: LabelledValue[] = [
    line("code", code),
    line("booking", summary.title),
    line("date", booking.date ? formatDate(booking.date, lang) : ""),
    line(summary.isGear ? "duration" : "people", summary.amountLabel),
    line("gear", summary.gearNames),
    line("name", contact.name.trim()),
    line("pickup", summary.isGear ? "" : contact.pickup.trim()),
    line("notes", contact.notes.trim()),
    { label: "Total", value: formatRupiah(summary.total) },
  ].filter((entry) => entry.value);

  const greeting = messageText.greeting[lang];
  const closing = messageText.closing[lang];
  return {
    greeting,
    lines,
    closing,
    text: [
      greeting,
      ...lines.map((entry) => `${entry.label}: ${entry.value}`),
      closing,
    ].join("\n"),
  };
};
