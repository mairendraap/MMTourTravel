import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { useLang } from "@/hooks/use-lang";
import { buildBookingMessage, summarizeBooking, validateBooking } from "@/lib/booking";
import { whatsappLink } from "@/lib/whatsapp";
import { useBookingStore } from "@/stores/booking-store";

/** Isi pesanan saat ini beserta ringkasan, pesan WhatsApp, dan kesalahannya. */
export const useBooking = () => {
  const { lang } = useLang();
  const booking = useBookingStore(
    useShallow(({ mode, packageId, cart, days, people, date, contact }) => ({
      mode, packageId, cart, days, people, date, contact,
    })),
  );

  return useMemo(() => {
    const message = buildBookingMessage(booking, lang);
    return {
      booking,
      summary: summarizeBooking(booking, lang),
      errors: validateBooking(booking),
      message,
      whatsappUrl: whatsappLink(message.text),
    };
  }, [booking, lang]);
};
