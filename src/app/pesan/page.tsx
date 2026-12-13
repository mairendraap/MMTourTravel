import type { Metadata } from "next";
import { PageTransition } from "@/components/layout/page-transition";
import { BookingBuilder } from "@/features/booking/builder/booking-builder";

export const metadata: Metadata = { title: "Pesan" };

export default function BookingPage() {
  return (
    <PageTransition>
      <BookingBuilder />
    </PageTransition>
  );
}
