"use client";

import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { isPackageId } from "@/content/packages";
import { BookingNav } from "@/features/booking/shared/booking-nav";
import { bookingStatus } from "@/features/booking/shared/booking-status";
import { Scenery } from "@/features/booking/shared/scenery";
import { TicketCard } from "@/features/booking/ticket/ticket-card";
import { useLang } from "@/hooks/use-lang";
import { formatDate } from "@/lib/date";
import { formatDays, formatPeople } from "@/lib/format";
import { loc } from "@/lib/localized";
import { lookupBooking, PaymentError, type LookedUpBooking } from "@/lib/payment";
import { readLastCode, saveLastCode } from "@/lib/saved-lookup";
import { whatsappLink } from "@/lib/whatsapp";
import { LookupPayment } from "./lookup-payment";

const text = {
  title: loc("Cek pesanan", "Check booking"),
  intro: loc(
    "Tidak perlu login. Masukkan kode booking Anda untuk cek status, bayar, dan membuka tiket.",
    "No login needed. Enter your booking code to check the status, pay, and open your ticket.",
  ),
  hint: loc(
    "Kodenya ada di tiket yang muncul setelah Anda memesan. Hilang? Tanya admin lewat WhatsApp.",
    "The code is on the ticket you saw after booking. Lost it? Ask our admin on WhatsApp.",
  ),
  code: loc("Kode booking", "Booking code"),
  submit: loc("Cek", "Check"),
  checking: loc("Mengecek…", "Checking…"),
  codeError: loc("Isi kode booking.", "Enter the booking code."),
  failed: loc("Pesanan belum bisa dicek. Coba lagi.", "Couldn't check the booking. Try again."),
  gearTitle: loc("Sewa alat hiking", "Gear rental"),
  date: loc("Tanggal", "Date"),
  returnDate: loc("Kembali", "Return"),
  people: loc("Peserta", "People"),
  duration: loc("Lama sewa", "Duration"),
  bookedBy: loc("Nama pemesan", "Booked by"),
  gear: loc("Alat", "Gear"),
  refresh: loc("Muat ulang status", "Refresh status"),
  ask: loc("Tanya admin", "Ask the admin"),
  askMessage: loc(
    "Halo MM Tour Banyuwangi, saya mau tanya soal pesanan {code}.",
    "Hello MM Tour Banyuwangi, I have a question about booking {code}.",
  ),
  other: loc("Cek kode lain", "Check another code"),
  bookAgain: loc("Pesan tanggal lain", "Book another date"),
};

/** Cek pesanan dan tiket tanpa login, cukup dengan kode booking. */
export function LookupView({ initialCode }: { initialCode: string }) {
  const { lang, t } = useLang();
  const [code, setCode] = useState(initialCode);
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState<LookedUpBooking | null>(null);

  const cleanCode = code.trim().toUpperCase().replace(/\s+/g, "");
  const codeError = !cleanCode && t(text.codeError);

  const run = async (lookupCode: string) => {
    setBusy(true);
    setError("");
    try {
      const found = await lookupBooking(lookupCode);
      setBooking(found);
      saveLastCode(found.code);
      // Kode ikut di alamat, supaya halaman yang dimuat ulang atau disimpan langsung membuka tiketnya.
      window.history.replaceState(null, "", `/cek-pesanan?kode=${encodeURIComponent(found.code)}`);
    } catch (cause) {
      // Tiket yang sudah tampil dibiarkan, misalnya saat koneksi terputus sebentar.
      setError(cause instanceof PaymentError ? cause.message : t(text.failed));
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setShowErrors(true);
    if (codeError) return;
    void run(cleanCode);
  };

  // Tautan berisi kode langsung membuka tiketnya. Tanpa kode, isian diisi kode terakhir di browser ini.
  const restored = useRef(false);
  const onRestore = useEffectEvent(() => {
    if (cleanCode) void run(cleanCode);
    else setCode(readLastCode());
  });
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    onRestore();
  }, []);

  const checkOther = () => {
    setBooking(null);
    setCode("");
    setShowErrors(false);
    window.history.replaceState(null, "", "/cek-pesanan");
  };

  const status = booking ? bookingStatus[booking.status] : null;
  const facts = booking
    ? [
        { label: text.date, value: booking.date ? formatDate(booking.date, lang) : "-" },
        booking.kind === "gear" && booking.endDate && { label: text.returnDate, value: formatDate(booking.endDate, lang) },
        booking.kind === "tour"
          ? { label: text.people, value: formatPeople(booking.pax, lang) }
          : { label: text.duration, value: formatDays(booking.days, lang) },
        { label: text.bookedBy, value: booking.name },
        booking.gear && { label: text.gear, value: booking.gear },
      ].filter((fact) => !!fact)
    : [];

  if (booking && status) {
    return (
      <main className="px-gutter min-h-screen bg-ocean pb-24 text-white">
        <BookingNav />
        <div aria-live="polite">
          <h1 className="-ml-[.03em] pt-[clamp(12px,2vw,28px)] text-[min(11vw,92px)]/[.98] font-extrabold tracking-[-.06em]">
            {t(status.headline)}
          </h1>
          <p className="mt-4 mb-[clamp(24px,3vw,40px)] max-w-[38em] text-lg/[1.6] text-[#d3e4ea]">
            {t(status.message)}
            {booking.remark && <strong className="mt-1 block font-semibold text-white">{booking.remark}</strong>}
          </p>
        </div>
        <TicketCard
          mode={booking.kind}
          packageId={isPackageId(booking.packageId) ? booking.packageId : "ijen"}
          title={booking.kind === "tour" ? booking.packageName : t(text.gearTitle)}
          facts={facts}
          status={booking.status}
          code={booking.code}
          total={booking.total}
        />
        {error && (
          <p role="alert" className="mt-5 max-w-130 rounded-xl bg-[#fbe9e7] px-4.5 py-3.5 font-semibold text-[#8c1d18]">
            {error}
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          {booking.status === "rejected" && <ButtonLink href="/pesan">{t(text.bookAgain)}</ButtonLink>}
          <ButtonLink href={whatsappLink(t(text.askMessage).replace("{code}", booking.code))} variant="whatsapp">
            {t(text.ask)}
          </ButtonLink>
          <Button variant="light" onClick={() => run(booking.code)} disabled={busy}>
            {t(busy ? text.checking : text.refresh)}
          </Button>
          <Button variant="plain" onClick={checkOther} className="inset-ring-2 inset-ring-white/60">
            {t(text.other)}
          </Button>
        </div>
        {booking.canPay && (
          <div className="mt-8 max-w-130">
            <LookupPayment key={booking.code} booking={booking} onPaid={setBooking} />
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="px-gutter relative isolate min-h-screen overflow-hidden bg-ocean pb-[clamp(260px,30vw,460px)] text-white">
      {/* Dibalik di layar lebar supaya pulaunya di kanan, tidak di belakang formulir. */}
      <Scenery className="-z-1 md:-scale-x-100" place="pulau-merah" />
      <BookingNav />
      <h1 className="-ml-[.04em] pt-[clamp(12px,2vw,28px)] text-[min(15vw,132px)]/[.95] font-extrabold tracking-[-.065em]">
        {t(text.title)}
      </h1>
      <p className="mt-5 max-w-[32em] text-lg/[1.6] text-[#d3e4ea]">{t(text.intro)}</p>
      <form noValidate onSubmit={submit} className="mt-8 grid max-w-130 gap-5 sm:grid-cols-[minmax(0,1fr)_170px]">
        <TextField
          id="lookup-code"
          label={t(text.code)}
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          placeholder="TRP-XXXXXX"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          error={showErrors && codeError}
        />
        <Button type="submit" disabled={busy} aria-busy={busy} className="sm:mt-8 sm:self-start">
          {t(busy ? text.checking : text.submit)}
        </Button>
      </form>
      <p className="mt-4 max-w-130 text-[15px]/[1.6] text-[#d3e4ea]">{t(text.hint)}</p>
      {error && (
        <p role="alert" className="mt-5 max-w-130 rounded-xl bg-[#fbe9e7] px-4.5 py-3.5 font-semibold text-[#8c1d18]">
          {error}
        </p>
      )}
    </main>
  );
}
