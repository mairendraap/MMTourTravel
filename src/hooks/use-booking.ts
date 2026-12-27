import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { useContent } from "@/hooks/use-content";
import { useLang } from "@/hooks/use-lang";
import { buildBookingMessage, summarizeBooking, validateBooking } from "@/lib/booking";
import { whatsappLink } from "@/lib/whatsapp";
import { selectBookingCode, useBookingStore } from "@/stores/booking-store";

/** Isi pesanan saat ini beserta ringkasan, pesan WhatsApp, dan kesalahannya. */
export const useBooking = () => {
  const { lang } = useLang();
  const content = useContent();
  const booking = useBookingStore(
    useShallow(({ mode, packageId, cart, days, people, date, contact }) => ({
      mode, packageId, cart, days, people, date, contact,
    })),
  );

  const code = useBookingStore(selectBookingCode);

  // Harga dan nama dibaca fungsi-fungsi ini lewat getContent(), jadi dihitung ulang saat isi landing berubah.
  return useMemo(() => {
    void content;
    const message = buildBookingMessage(booking, lang, code);
    return {
      booking,
      summary: summarizeBooking(booking, lang),
      errors: validateBooking(booking),
      message,
      code,
      whatsappUrl: whatsappLink(message.text, booking.mode === "tour" ? "trip" : "gear"),
    };
  }, [booking, lang, code, content]);
};
