"use client";

import { ContactFields } from "@/features/booking/shared/contact-fields";
import { useLang } from "@/hooks/use-lang";
import type { BookingError } from "@/lib/booking";
import { loc } from "@/lib/localized";
import { StepTitle } from "./step-title";

const text = { title: loc("Siapa yang kami hubungi?", "Who should we contact?") };

export function ContactStep({ errors }: { errors: BookingError[] }) {
  const { t } = useLang();

  return (
    <>
      <StepTitle>{t(text.title)}</StepTitle>
      <ContactFields errors={errors} className="mt-5 max-w-140" />
    </>
  );
}
