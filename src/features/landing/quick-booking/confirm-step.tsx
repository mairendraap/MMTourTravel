"use client";

import { Button, ButtonLink } from "@/components/ui/button";
import { useSubmitBooking } from "@/features/booking/shared/use-submit-booking";
import { useBooking } from "@/hooks/use-booking";
import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { StepTitle } from "./step-title";

const text = {
  title: loc("Cek pesannya, lalu kirim", "Check the message, then send"),
  send: loc("Kirim via WhatsApp", "Send on WhatsApp"),
  pay: loc("Bayar sekarang", "Pay now"),
};

export function ConfirmStep() {
  const { t } = useLang();
  const { message } = useBooking();
  const { whatsappUrl, confirmByWhatsapp, goToPayment } = useSubmitBooking();

  return (
    <>
      <StepTitle>{t(text.title)}</StepTitle>
      <div className="mt-5 rounded-2xl bg-mint p-[clamp(14px,2vw,24px)]">
        <div className="flex flex-col gap-1 rounded-2xl rounded-tl bg-white px-5 py-4.5 wrap-anywhere">
          <p>{message.greeting}</p>
          {message.lines.map((line) => (
            <p key={line.label}>
              <strong className="font-semibold">{line.label}:</strong> {line.value}
            </p>
          ))}
          <p>{message.closing}</p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-3">
        <ButtonLink href={whatsappUrl} variant="whatsapp" onClick={confirmByWhatsapp}>
          {t(text.send)}
        </ButtonLink>
        <Button variant="outline" onClick={goToPayment}>
          {t(text.pay)}
        </Button>
      </div>
    </>
  );
}
