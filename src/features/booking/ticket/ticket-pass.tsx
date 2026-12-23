"use client";

import { useBooking } from "@/hooks/use-booking";
import { useLang } from "@/hooks/use-lang";
import { formatDayMonth } from "@/lib/date";
import { loc } from "@/lib/localized";
import { useBookingStore } from "@/stores/booking-store";
import { TicketCard } from "./ticket-card";

const text = {
  date: loc("Tanggal", "Date"),
  duration: loc("Lama sewa", "Duration"),
  people: loc("Peserta", "People"),
  pickup: loc("Dijemput", "Pick-up"),
  bookedBy: loc("Nama pemesan", "Booked by"),
  gear: loc("Alat", "Gear"),
};

/** Tiket dari pesanan yang baru dibuat di tab ini. */
export function TicketPass() {
  const { lang } = useLang();
  const { booking, summary, code } = useBooking();
  const paid = useBookingStore((state) => state.status === "paid");
  const { contact, date, mode, packageId } = booking;
  const pickup = [summary.tour.itinerary[0].time, contact.pickup.trim()].filter(Boolean).join(", ");

  const facts = [
    { label: text.date, value: `${formatDayMonth(date, lang)} ${date.slice(0, 4)}` },
    { label: summary.isGear ? text.duration : text.people, value: summary.amountLabel },
    !summary.isGear && { label: text.pickup, value: pickup },
    { label: text.bookedBy, value: contact.name },
    summary.gearNames && { label: text.gear, value: summary.gearNames },
  ].filter((fact) => !!fact);

  return (
    <TicketCard
      mode={mode}
      packageId={packageId}
      title={summary.title}
      facts={facts}
      status={paid ? "paid" : "waiting"}
      code={code}
      total={summary.total}
    />
  );
}
