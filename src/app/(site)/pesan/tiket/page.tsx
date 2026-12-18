import type { Metadata } from "next";
import { PageTransition } from "@/components/layout/page-transition";
import { BookingGuard } from "@/features/booking/shared/booking-guard";
import { TicketView } from "@/features/booking/ticket/ticket-view";

export const metadata: Metadata = { title: "Tiket", robots: { index: false } };

export default function TicketPage() {
  return (
    <PageTransition>
      <BookingGuard page="ticket">
        <TicketView />
      </BookingGuard>
    </PageTransition>
  );
}
