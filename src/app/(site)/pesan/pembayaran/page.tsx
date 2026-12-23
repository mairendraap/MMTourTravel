import type { Metadata } from "next";
import { PageTransition } from "@/components/layout/page-transition";
import { GearPayment } from "@/features/booking/payment/gear-payment";
import { BookingGuard } from "@/features/booking/shared/booking-guard";

export const metadata: Metadata = { title: "Pembayaran", robots: { index: false } };

export default function PaymentPage() {
  return (
    <PageTransition>
      <BookingGuard page="payment">
        <GearPayment />
      </BookingGuard>
    </PageTransition>
  );
}
