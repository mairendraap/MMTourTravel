"use client";

import { useRef, useState } from "react";
import { focusFirstError } from "@/features/booking/shared/contact-fields";
import { useSubmitBooking } from "@/features/booking/shared/use-submit-booking";
import { useBookingStore } from "@/stores/booking-store";
import { AddGearSection } from "./add-gear-section";
import { BookingStage } from "./booking-stage";
import { ContactSection } from "./contact-section";
import { MobileTotalBar } from "./mobile-total-bar";

/** Halaman "atur pesanan": kalimat, alat tambahan, lalu data pemesan. */
export function BookingBuilder() {
  const mode = useBookingStore((state) => state.mode);
  const { errors, whatsappUrl, submit, sending, sendError } = useSubmitBooking();
  const [showErrors, setShowErrors] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const scrollToForm = () => formRef.current?.scrollIntoView();

  const revealErrors = () => {
    setShowErrors(true);
    scrollToForm();
    focusFirstError(errors);
  };

  const pay = () => (errors.length > 0 ? revealErrors() : submit());

  return (
    <>
      <main>
        <BookingStage onFinish={scrollToForm} />
        {mode === "tour" && <AddGearSection />}
        <ContactSection
          formRef={formRef}
          errors={showErrors ? errors : []}
          whatsappUrl={whatsappUrl}
          mode={mode}
          sending={sending}
          sendError={sendError}
          onPay={pay}
        />
      </main>
      <MobileTotalBar mode={mode} sending={sending} complete={errors.length === 0} onPay={pay} onFillForm={scrollToForm} />
    </>
  );
}
