"use client";

import { TextArea, TextField } from "@/components/ui/text-field";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import type { BookingError } from "@/lib/booking";
import { loc } from "@/lib/localized";
import { useBookingStore } from "@/stores/booking-store";

const text = {
  name: loc("Nama lengkap", "Full name"),
  namePlaceholder: loc("Nama sesuai KTP", "Name as on your ID"),
  nameError: loc("Isi nama lengkap Anda.", "Enter your full name."),
  phone: loc("Nomor WhatsApp", "WhatsApp number"),
  phoneError: loc("Isi nomor WhatsApp yang aktif.", "Enter an active WhatsApp number."),
  email: loc("Email (opsional)", "Email (optional)"),
  emailError: loc("Format email belum benar.", "That email does not look right."),
  pickup: loc("Dijemput di mana? (opsional)", "Where do we pick you up? (optional)"),
  pickupPlaceholder: loc("Nama hotel atau homestay", "Hotel or homestay name"),
  notes: loc("Catatan (opsional)", "Notes (optional)"),
  notesPlaceholder: loc(
    "Contoh: ada anak kecil, atau minta berangkat lebih pagi",
    "Example: travelling with a small child, or an earlier start",
  ),
};

export const contactFieldId = {
  name: "contact-name",
  phone: "contact-phone",
  email: "contact-email",
};

/** Fokuskan kolom pertama yang salah. */
export const focusFirstError = (errors: BookingError[]) => {
  const field = errors.find((error) => error !== "gear");
  if (field) document.getElementById(contactFieldId[field])?.focus({ preventScroll: true });
};

interface Props {
  /** Kesalahan yang perlu ditampilkan. Kosong sebelum pengguna mencoba lanjut. */
  errors: BookingError[];
  /** Tampilkan juga kolom tempat jemput dan catatan */
  withDetails?: boolean;
  className?: string;
}

export function ContactFields({ errors, withDetails, className }: Props) {
  const { t } = useLang();
  const contact = useBookingStore((state) => state.contact);
  const mode = useBookingStore((state) => state.mode);
  const setContact = useBookingStore((state) => state.setContact);

  return (
    <div className={cn("grid gap-5", className)}>
      <TextField
        id={contactFieldId.name}
        label={t(text.name)}
        placeholder={t(text.namePlaceholder)}
        autoComplete="name"
        value={contact.name}
        onChange={(event) => setContact("name", event.target.value)}
        error={errors.includes("name") && t(text.nameError)}
      />
      <TextField
        id={contactFieldId.phone}
        label={t(text.phone)}
        type="tel"
        placeholder="+62 8xx-xxxx-xxxx"
        autoComplete="tel"
        value={contact.phone}
        onChange={(event) => setContact("phone", event.target.value)}
        error={errors.includes("phone") && t(text.phoneError)}
      />
      <TextField
        id={contactFieldId.email}
        label={t(text.email)}
        type="email"
        placeholder="nama@email.com"
        autoComplete="email"
        value={contact.email}
        onChange={(event) => setContact("email", event.target.value)}
        error={errors.includes("email") && t(text.emailError)}
      />
      {withDetails && mode === "tour" && (
        <TextField
          id="contact-pickup"
          label={t(text.pickup)}
          placeholder={t(text.pickupPlaceholder)}
          autoComplete="off"
          value={contact.pickup}
          onChange={(event) => setContact("pickup", event.target.value)}
        />
      )}
      {withDetails && (
        <TextArea
          id="contact-notes"
          label={t(text.notes)}
          placeholder={t(text.notesPlaceholder)}
          value={contact.notes}
          onChange={(event) => setContact("notes", event.target.value)}
          className="sm:col-span-full"
        />
      )}
    </div>
  );
}
