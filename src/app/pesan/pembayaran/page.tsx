import type { Metadata } from "next";
import { PageTransition } from "@/components/layout/page-transition";
import { PaymentView } from "@/features/booking/payment/payment-view";
import { BookingGuard } from "@/features/booking/shared/booking-guard";

export const metadata: Metadata = { title: "Pembayaran", robots: { index: false } };

export default function PaymentPage() {
  return (
    <PageTransition>
      <BookingGuard page="payment">
        <PaymentView />
      </BookingGuard>
    </PageTransition>
  );
}
