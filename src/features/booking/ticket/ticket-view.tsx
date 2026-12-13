"use client";

import { useRouter } from "next/navigation";
import { Button, ButtonLink } from "@/components/ui/button";
import { BookingNav } from "@/features/booking/shared/booking-nav";
import { getBookingColors } from "@/features/booking/shared/booking-theme";
import { Scenery } from "@/features/booking/shared/scenery";
import { useBooking } from "@/hooks/use-booking";
import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { useBookingStore } from "@/stores/booking-store";
import { TicketPass } from "./ticket-pass";

const text = {
  seeYou: loc("Sampai ketemu di", "See you in"),
  gearNoted: loc("Alatnya kami catat.", "Your gear is noted."),
  send: loc("Kirim tiket ke WhatsApp", "Send ticket to WhatsApp"),
  pay: loc("Bayar sekarang", "Pay now"),
  again: loc("Buat pesanan lain", "Make another booking"),
};

export function TicketView() {
  const { t } = useLang();
  const router = useRouter();
  const { booking, summary, whatsappUrl } = useBooking();
  const status = useBookingStore((state) => state.status);
  const startNew = useBookingStore((state) => state.startNew);
  const colors = getBookingColors(booking.mode, booking.packageId);

  const bookAgain = () => {
    startNew();
    router.push("/pesan", { transitionTypes: ["nav-back"] });
  };

  return (
    <main
      className="px-gutter relative isolate min-h-250 overflow-hidden"
      style={{ backgroundColor: colors.background, color: colors.text }}
    >
      <Scenery className="-z-1" />
      <BookingNav />
      <h1
        className="-ml-[.03em] mt-[clamp(12px,2vw,28px)] mb-[clamp(28px,3.4vw,48px)] text-[min(12vw,84px)]/[.98] font-extrabold tracking-[-.06em] md:text-[min(8.2vw,118px)]/[.98]"
        style={{ color: colors.heading }}
      >
        {summary.isGear ? t(text.gearNoted) : `${t(text.seeYou)} ${t(summary.tour.farewell)}.`}
      </h1>
      <TicketPass />
      <div className="mt-6 mb-[clamp(300px,30vw,460px)] flex flex-wrap gap-3">
        <ButtonLink href={whatsappUrl} variant="whatsapp">
          {t(text.send)}
        </ButtonLink>
        {status === "waiting" && (
          <ButtonLink href="/pesan/pembayaran" variant="dark">
            {t(text.pay)}
          </ButtonLink>
        )}
        <Button variant="light" onClick={bookAgain}>
          {t(text.again)}
        </Button>
      </div>
    </main>
  );
}
