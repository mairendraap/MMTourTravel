"use client";

import { Button, ButtonLink } from "@/components/ui/button";
import { useSubmitBooking } from "@/features/booking/shared/use-submit-booking";
import { useBooking } from "@/hooks/use-booking";
import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { StepTitle } from "./step-title";

const text = {
  title: loc("Cek dulu, lalu pesan", "Check it, then book"),
  pay: loc("Bayar sekarang", "Pay now"),
  sendBooking: loc("Kirim pesanan", "Send booking"),
  sending: loc("Mengirim…", "Sending…"),
  ask: loc("Tanya dulu lewat WhatsApp", "Ask on WhatsApp first"),
  tourHint: loc(
    "Admin mengecek ketersediaan lalu mengabari lewat WhatsApp. Bayarnya nanti, setelah dikonfirmasi.",
    "We check availability and reply on WhatsApp. You pay later, once it's confirmed.",
  ),
  gearHint: loc(
    "Kode booking keluar di langkah berikutnya, lalu langsung bayar dengan QRIS atau transfer.",
    "You get a booking code in the next step, then pay right away by QRIS or bank transfer.",
  ),
};

export function ConfirmStep() {
  const { t } = useLang();
  const { message, booking } = useBooking();
  const { whatsappUrl, submit, sending, sendError } = useSubmitBooking();
  const tour = booking.mode === "tour";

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
        <Button onClick={submit} disabled={sending} aria-busy={sending}>
          {t(!tour ? text.pay : sending ? text.sending : text.sendBooking)}
        </Button>
        <ButtonLink href={whatsappUrl} variant="outline">
          {t(text.ask)}
        </ButtonLink>
      </div>
      {sendError && (
        <p role="alert" className="mt-4 rounded-xl bg-[#fbe9e7] px-4.5 py-3.5 font-semibold text-[#8c1d18]">
          {sendError}
        </p>
      )}
      <p className="mt-4 text-slate">{t(tour ? text.tourHint : text.gearHint)}</p>
    </>
  );
}
