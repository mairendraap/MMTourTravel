"use client";

import { useState } from "react";
import { SmoothSwap } from "@/components/ui/smooth-swap";
import { SAMPLE_BOOKING_CODE } from "@/content/site";
import { BookingNav } from "@/features/booking/shared/booking-nav";
import { useBooking } from "@/hooks/use-booking";
import { useLang } from "@/hooks/use-lang";
import { formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";
import { checkPaymentStatus } from "@/lib/payment";
import { useBookingStore } from "@/stores/booking-store";
import { CardMethod } from "./methods/card-method";
import { EwalletMethod } from "./methods/ewallet-method";
import { QrisMethod } from "./methods/qris-method";
import { VirtualAccountMethod } from "./methods/virtual-account-method";
import { GearPayment } from "./gear-payment";
import { PaymentMethodList } from "./payment-method-list";

const text = {
  code: loc("Kode", "Code"),
  failed: loc(
    "Pembayaran gagal. Coba lagi atau ganti cara bayar.",
    "Payment failed. Try again or pick another way to pay.",
  ),
  secure: loc("Diproses aman via Doku / Midtrans.", "Processed securely by Doku / Midtrans."),
};

/** Tambah cara bayar baru cukup di daftar ini. */
const methods = [
  { id: "qris", label: loc("QRIS", "QRIS"), Method: QrisMethod },
  { id: "va", label: loc("Virtual account", "Virtual account"), Method: VirtualAccountMethod },
  { id: "ewallet", label: loc("E-wallet", "E-wallet"), Method: EwalletMethod },
  { id: "card", label: loc("Kartu", "Card"), Method: CardMethod },
];

/** Sewa alat sudah tersambung ke server. Paket wisata masih memakai alur contoh. */
export function PaymentView() {
  const mode = useBookingStore((state) => state.mode);
  return mode === "gear" ? <GearPayment /> : <TourPayment />;
}

function TourPayment() {
  const { t } = useLang();
  const { summary } = useBooking();
  const setStatus = useBookingStore((state) => state.setStatus);
  const [methodId, setMethodId] = useState(methods[0].id);
  const [failed, setFailed] = useState(false);

  const total = formatRupiah(summary.total);

  const choose = (id: string) => {
    setMethodId(id);
    setFailed(false);
  };

  const confirm = async () => {
    const result = await checkPaymentStatus();
    setFailed(result === "failed");
    // Setelah lunas, <BookingGuard> memindahkan halaman ke tiket.
    if (result === "paid") setStatus("paid");
  };

  return (
    <main className="px-gutter min-h-screen bg-ocean pb-24 text-white">
      <BookingNav back="edit" />
      <div className="grid items-start gap-[clamp(32px,6vw,96px)] pt-[clamp(12px,2vw,28px)] md:grid-cols-[minmax(0,1fr)_minmax(320px,460px)]">
        <div className="@container min-w-0">
          {/* Ukuran angka menyesuaikan jumlah digit supaya selalu muat satu baris. */}
          <h1
            className="-ml-[.04em] leading-[.95] font-extrabold tracking-[-.065em] whitespace-nowrap"
            style={{ fontSize: `min(146px, calc(100cqw / ${(total.length * 0.57).toFixed(2)}))` }}
          >
            {total}
          </h1>
          <p className="mt-4.5 max-w-[32em] text-lg/[1.6] text-[#d3e4ea]">
            {summary.title}. {summary.when}.{" "}
            <span className="whitespace-nowrap">
              {t(text.code)} {SAMPLE_BOOKING_CODE}.
            </span>
          </p>
          <PaymentMethodList
            options={methods.map(({ id, label }) => ({ id, label: t(label) }))}
            value={methodId}
            onChange={choose}
          />
        </div>
        <div className="min-w-0">
          {failed && (
            <p role="alert" className="mb-3 rounded-xl bg-[#fbe9e7] px-4.5 py-3.5 font-semibold text-[#8c1d18]">
              {t(text.failed)}
            </p>
          )}
          <SmoothSwap id={methodId}>
            {(shown) => {
              const { Method } = methods.find((method) => method.id === shown) ?? methods[0];
              return <Method total={total} onConfirm={confirm} />;
            }}
          </SmoothSwap>
          <p className="mt-4 text-sm text-[#d3e4ea]">{t(text.secure)}</p>
        </div>
      </div>
    </main>
  );
}
