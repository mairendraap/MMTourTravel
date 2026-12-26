"use client";

import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { loc } from "@/lib/localized";
import type { PaymentInfo } from "@/lib/payment";

const text = {
  alt: loc("Kode QRIS untuk membayar pesanan ini", "QRIS code to pay for this booking"),
  phone: loc(
    "Bayar dari HP ini? Screenshot QR-nya, lalu pilih gambarnya di menu scan aplikasi bank atau e-wallet Anda.",
    "Paying on this phone? Screenshot the QR, then pick the image in your bank or e-wallet app's scan menu.",
  ),
  test: loc(
    "Mode uji coba. QR ini tidak bisa dibayar dengan uang sungguhan.",
    "Test mode. This QR can't be paid with real money.",
  ),
};

/** Gambar QR dari Midtrans, dengan tanda selama kuncinya masih sandbox. */
export function QrisImage({ info, className }: { info: PaymentInfo; className?: string }) {
  const { t } = useLang();
  return (
    <>
      {/* Alamat gambarnya berubah tiap transaksi. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={info.qrCodeUrl} alt={t(text.alt)} className={cn("mx-auto my-5 block aspect-square w-full", className)} />
      <p className="mb-5 text-[15px]/[1.5] text-slate md:hidden">{t(text.phone)}</p>
      {info.testMode && (
        <p className="mb-5 rounded-xl bg-[#ffe9c7] px-4 py-3 text-[15px]/[1.5] font-semibold text-[#6b3f00]">{t(text.test)}</p>
      )}
    </>
  );
}
