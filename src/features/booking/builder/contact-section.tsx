"use client";

import type { MouseEvent, RefObject } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { FieldError } from "@/components/ui/text-field";
import { ContactFields } from "@/features/booking/shared/contact-fields";
import { useLang } from "@/hooks/use-lang";
import type { BookingError } from "@/lib/booking";
import { loc } from "@/lib/localized";
import { BookingSummary } from "./booking-summary";

const text = {
  title: loc("Siapa yang kami hubungi?", "Who should we contact?"),
  pay: loc("Lanjut ke Pembayaran", "Continue to Payment"),
  send: loc("Kirim via WhatsApp", "Send on WhatsApp"),
  hint: loc(
    "Masih ada yang mau ditanyakan? Kirim lewat WhatsApp dulu, bayarnya nanti.",
    "Still have questions? Send it on WhatsApp first and pay later.",
  ),
  gearError: loc("Pilih minimal satu alat di bagian atas.", "Choose at least one item at the top."),
};

interface Props {
  formRef: RefObject<HTMLFormElement | null>;
  errors: BookingError[];
  whatsappUrl: string;
  onPay: () => void;
  onWhatsapp: (event: MouseEvent) => void;
}

export function ContactSection({ formRef, errors, whatsappUrl, onPay, onWhatsapp }: Props) {
  const { t } = useLang();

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
          <Button type="submit">{t(text.pay)}</Button>
          <ButtonLink href={whatsappUrl} variant="whatsapp" onClick={onWhatsapp}>
            {t(text.send)}
          </ButtonLink>
        </div>
        <p className="mt-4 max-w-[34em] text-slate">{t(text.hint)}</p>
        {errors.includes("gear") && <FieldError>{t(text.gearError)}</FieldError>}
      </form>
      <BookingSummary />
    </section>
  );
}
