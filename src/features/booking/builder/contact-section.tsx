"use client";

import type { RefObject } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { FieldError } from "@/components/ui/text-field";
import { ContactFields } from "@/features/booking/shared/contact-fields";
import { useLang } from "@/hooks/use-lang";
import type { BookingError } from "@/lib/booking";
import type { BookingMode } from "@/types";
import { loc } from "@/lib/localized";
import { BookingSummary } from "./booking-summary";

const text = {
  title: loc("Siapa yang kami hubungi?", "Who should we contact?"),
  pay: loc("Lanjut ke Pembayaran", "Continue to Payment"),
  hint: loc(
    "Kode booking keluar di langkah berikutnya, lalu langsung bayar dengan QRIS atau transfer.",
    "You get a booking code in the next step, then pay right away by QRIS or bank transfer.",
  ),
  gearError: loc("Pilih minimal satu alat di bagian atas.", "Choose at least one item at the top."),
  send: loc("Kirim pesanan", "Send booking"),
  sending: loc("Mengirim…", "Sending…"),
  ask: loc("Tanya dulu lewat WhatsApp", "Ask on WhatsApp first"),
  tourHint: loc(
    "Admin mengecek ketersediaan lalu mengabari lewat WhatsApp. Bayarnya nanti, setelah pesanan dikonfirmasi.",
    "We check availability and reply on WhatsApp. You pay later, once the booking is confirmed.",
  ),
};

interface Props {
  formRef: RefObject<HTMLFormElement | null>;
  errors: BookingError[];
  whatsappUrl: string;
  mode: BookingMode;
  sending: boolean;
  sendError: string;
  onPay: () => void;
}

export function ContactSection({ formRef, errors, whatsappUrl, mode, sending, sendError, onPay }: Props) {
  const { t } = useLang();
  const tour = mode === "tour";

  return (
    <section className="px-gutter grid items-start gap-[clamp(32px,6vw,96px)] pt-[clamp(56px,7vw,104px)] pb-26 md:grid-cols-[minmax(0,1fr)_minmax(320px,400px)] md:gap-8 md:pb-[clamp(56px,7vw,104px)] lg:gap-[clamp(32px,6vw,96px)]">
      <form
        ref={formRef}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onPay();
        }}
        className="scroll-mt-6"
      >
        <h2 className="mb-8 text-[clamp(36px,4.6vw,66px)]/none font-extrabold tracking-[-.05em] text-ocean">
          {t(text.title)}
        </h2>
        <ContactFields errors={errors} withDetails className="gap-y-5.5 sm:grid-cols-2" />
        <div className="mt-7 flex flex-wrap gap-3">
          <Button type="submit" disabled={sending} aria-busy={sending}>
            {t(tour ? (sending ? text.sending : text.send) : text.pay)}
          </Button>
          <ButtonLink href={whatsappUrl} variant="outline">
            {t(text.ask)}
          </ButtonLink>
        </div>
        {sendError && (
          <p role="alert" className="mt-4 max-w-[34em] rounded-xl bg-[#fbe9e7] px-4.5 py-3.5 font-semibold text-[#8c1d18]">
            {sendError}
          </p>
        )}
        <p className="mt-4 max-w-[34em] text-slate">{t(tour ? text.tourHint : text.hint)}</p>
        {errors.includes("gear") && <FieldError>{t(text.gearError)}</FieldError>}
      </form>
      <BookingSummary />
    </section>
  );
}
