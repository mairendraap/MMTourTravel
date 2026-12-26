"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SmoothSwap } from "@/components/ui/smooth-swap";
import { focusFirstError } from "@/features/booking/shared/contact-fields";
import { useBooking } from "@/hooks/use-booking";
import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { ChooseStep } from "./choose-step";
import { ConfirmStep } from "./confirm-step";
import { ContactStep } from "./contact-step";
import { ScheduleStep } from "./schedule-step";
import { StepList } from "./step-list";
import { SummaryTicket } from "./summary-ticket";

const text = {
  title: loc("Atur perjalanan Anda", "Plan your trip"),
  intro: loc(
    "Empat langkah singkat. Di akhir, Anda dapat kode booking untuk cek status dan bayar.",
    "Four short steps. At the end you get a booking code to check the status and pay.",
  ),
  back: loc("Kembali", "Back"),
  next: loc("Lanjut", "Next"),
};

const steps = [
  { label: loc("Pilih", "Choose"), Content: ChooseStep },
  { label: loc("Jadwal", "Dates"), Content: ScheduleStep },
  { label: loc("Data diri", "Details"), Content: ContactStep },
  { label: loc("Konfirmasi", "Confirm"), Content: ConfirmStep },
];
const CONTACT_STEP = 2;

export function QuickBooking() {
  const { t } = useLang();
  const { errors } = useBooking();
  const [step, setStep] = useState(0);
  const [showErrors, setShowErrors] = useState(false);

  const missingGear = errors.includes("gear");
  const contactErrors = errors.filter((error) => error !== "gear");

  // Langkah terakhir hanya terbuka lewat tombol Lanjut setelah data diri benar.
  const canOpen = (target: number) =>
    target <= step || (target <= CONTACT_STEP && target <= step + 1 && !missingGear);

  const next = () => {
    if (step === CONTACT_STEP && contactErrors.length > 0) {
      setShowErrors(true);
      focusFirstError(contactErrors);
      return;
    }
    setShowErrors(false);
    setStep(step + 1);
  };

  return (
    <section id="pesan" className="px-gutter bg-ocean py-[clamp(64px,8vw,112px)]">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-x-12 gap-y-4 text-white">
        <h2 className="text-[clamp(34px,4.4vw,64px)]/[1.04] font-extrabold tracking-[-.035em]">
          {t(text.title)}
        </h2>
        <p className="max-w-[25em]">{t(text.intro)}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_300px] lg:grid-cols-[minmax(0,1fr)_minmax(300px,400px)]">
        <div className="flex min-w-0 flex-col rounded-2xl bg-white p-[clamp(20px,3vw,44px)] md:min-h-190">
          <StepList labels={steps.map(({ label }) => t(label))} current={step} canOpen={canOpen} onOpen={setStep} />
          <div className="flex-1">
            <SmoothSwap id={step}>
              {(shown) => {
                const { Content } = steps[shown];
                return <Content errors={showErrors ? contactErrors : []} />;
              }}
            </SmoothSwap>
          </div>
          <div className="mt-7 flex justify-between gap-3">
            {step > 0 && (
              <Button variant="ghost" onClick={() => setStep(step - 1)}>
                {t(text.back)}
              </Button>
            )}
            {step < steps.length - 1 && (
              <Button onClick={next} disabled={step === 0 && missingGear} className="ml-auto min-w-45">
                {t(text.next)}
              </Button>
            )}
          </div>
        </div>
        <SummaryTicket />
      </div>
    </section>
  );
}
