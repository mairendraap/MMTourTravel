"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { PaymentDetail } from "@/features/booking/payment/methods/payment-box";
import { QrisImage } from "@/features/booking/payment/methods/qris-image";
import { useLang } from "@/hooks/use-lang";
import { formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";
import {
  fetchPaymentState,
  lookupBooking,
  PaymentError,
  preparePayment,
  type LookedUpBooking,
  type PaymentInfo,
  type PaymentMethodId,
} from "@/lib/payment";
import { whatsappLink } from "@/lib/whatsapp";

const text = {
  title: loc("Bayar sekarang", "Pay now"),
  method: loc("Cara bayar", "Payment method"),
  qris: loc("QRIS", "QRIS"),
  transfer: loc("Transfer bank", "Bank transfer"),
  preparing: loc("Menyiapkan pembayaran…", "Preparing payment…"),
  checking: loc("Mengecek…", "Checking…"),
  check: loc("Cek status pembayaran", "Check payment status"),
  retry: loc("Coba lagi", "Try again"),
  newQr: loc("Buat QR baru", "Make a new QR"),
  scan: loc(
    "Pindai dengan aplikasi bank atau e-wallet apa pun yang mendukung QRIS. Status berubah sendiri setelah pembayaran masuk.",
    "Scan with any bank or e-wallet app that supports QRIS. The status updates by itself once the payment arrives.",
  ),
  qrisOff: loc(
    "QRIS sedang disiapkan. Untuk sekarang bayar lewat transfer bank.",
    "QRIS is being set up. For now please pay by bank transfer.",
  ),
  useTransfer: loc("Bayar lewat transfer", "Pay by transfer"),
  transferNote: loc(
    "Nominal harus sama persis. Kirim bukti transfer lewat WhatsApp, admin akan mengonfirmasi.",
    "The amount must match exactly. Send the receipt on WhatsApp and our admin will confirm.",
  ),
  account: loc("Nomor rekening", "Account number"),
  accountMissing: loc("Minta nomor rekening lewat WhatsApp", "Ask for the account number on WhatsApp"),
  owner: loc("atas nama", "account holder"),
  amount: loc("Jumlah", "Amount"),
  sendProof: loc("Kirim bukti transfer", "Send transfer receipt"),
  notYet: loc(
    "Pembayaran belum masuk. Kalau baru saja bayar, tunggu sebentar lalu cek lagi.",
    "No payment yet. If you just paid, wait a moment and check again.",
  ),
  expired: loc("QR sudah kedaluwarsa. Buat QR baru untuk membayar.", "The QR expired. Make a new one to pay."),
  proofMessage: loc(
    "Halo MM Tour Banyuwangi, saya sudah transfer untuk pesanan {code} sebesar {total}. Bukti transfer saya lampirkan.",
    "Hello MM Tour Banyuwangi, I have transferred {total} for booking {code}. My receipt is attached.",
  ),
  failed: loc("Terjadi kesalahan. Coba lagi.", "Something went wrong. Try again."),
};

const POLL_MS = 6000;

interface Props {
  booking: LookedUpBooking;
  /** Dipanggil dengan data terbaru setelah pembayaran tercatat atau status pesanan berubah */
  onUpdate: (booking: LookedUpBooking) => void;
}

/** Pembayaran di halaman cek pesanan, untuk pesanan yang sudah dikonfirmasi admin. */
export function LookupPayment({ booking, onUpdate }: Props) {
  const { t } = useLang();
  const [method, setMethod] = useState<PaymentMethodId>("qris");
  const [info, setInfo] = useState<PaymentInfo | null>(null);
  const [busy, setBusy] = useState<string | false>(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const total = formatRupiah(info?.total ?? booking.total);

  const fail = (cause: unknown) => setError(cause instanceof PaymentError ? cause.message : t(text.failed));

  const prepare = async (chosen: PaymentMethodId) => {
    setBusy(t(text.preparing));
    setError("");
    setNotice("");
    setInfo(null);
    try {
      const next = await preparePayment(booking.code, chosen);
      if (next.paid) onUpdate(await lookupBooking(booking.code));
      else setInfo(next);
    } catch (cause) {
      fail(cause);
    } finally {
      setBusy(false);
    }
  };

  // Satu kali per cara bayar, supaya QR Midtrans tidak dibuat berulang.
  const requested = useRef("");
  const onNeedPayment = useEffectEvent((chosen: PaymentMethodId) => void prepare(chosen));
  useEffect(() => {
    if (requested.current === method) return;
    requested.current = method;
    onNeedPayment(method);
  }, [method]);

  const ref = info?.method === "qris" ? info.midtransOrderId : undefined;

  /** Baca ulang pesanan. true kalau masih harus dibayar. */
  const refresh = async () => {
    const latest = await lookupBooking(booking.code);
    onUpdate(latest);
    return latest.canPay;
  };

  /** QR sudah dibayar atau hangus. Kalau pesanannya masih belum lunas, tawarkan QR baru. */
  const finish = async () => {
    if (!(await refresh())) return;
    setInfo(null);
    setNotice("");
    setError(t(text.expired));
  };

  const onPoll = useEffectEvent(async (midtransOrderId: string) => {
    try {
      if ((await fetchPaymentState(booking.code, midtransOrderId)) !== "pending") await finish();
    } catch {
      // Koneksi sempat putus: dicoba lagi di giliran berikutnya.
    }
  });
  useEffect(() => {
    if (!ref) return;
    const timer = setInterval(() => void onPoll(ref), POLL_MS);
    return () => clearInterval(timer);
  }, [ref]);

  const check = async () => {
    setBusy(t(text.checking));
    setError("");
    setNotice("");
    try {
      if (ref && (await fetchPaymentState(booking.code, ref)) !== "pending") await finish();
      else if (await refresh()) setNotice(t(text.notYet));
    } catch (cause) {
      fail(cause);
    } finally {
      setBusy(false);
    }
  };

  const choose = (next: PaymentMethodId) => {
    if (next === method) return;
    setInfo(null);
    setMethod(next);
  };

  const proofUrl = whatsappLink(
    t(text.proofMessage).replace("{code}", booking.code).replace("{total}", total),
    booking.kind === "tour" ? "trip" : "gear",
  );

  const body = () => {
    if (!info) {
      return busy ? (
        <p className="py-6 text-slate">{busy}</p>
      ) : (
        <Button onClick={() => prepare(method)} className="mt-2">
          {t(method === "qris" ? text.newQr : text.retry)}
        </Button>
      );
    }
    if (info.method === "qris" && info.unavailable) {
      return (
        <>
          <p className="text-slate">{t(text.qrisOff)}</p>
          <Button onClick={() => choose("transfer")} className="mt-5">
            {t(text.useTransfer)}
          </Button>
        </>
      );
    }
    if (info.method === "qris") {
      return (
        <>
          <p className="text-slate">{t(text.scan)}</p>
          <QrisImage info={info} className="max-w-64" />
          <PaymentDetail label={t(text.amount)} value={total} />
          <Button onClick={check} disabled={!!busy} className="w-full">
            {busy || t(text.check)}
          </Button>
        </>
      );
    }
    const bank = info.bank;
    return (
      <>
        <p className="mb-5 text-slate">{t(text.transferNote)}</p>
        <PaymentDetail
          label={[bank?.bank, t(text.account)].filter(Boolean).join(" · ")}
          value={bank?.ready ? bank.number : t(text.accountMissing)}
        />
        {bank?.owner && <PaymentDetail label={t(text.owner)} value={bank.owner} />}
        <PaymentDetail label={t(text.amount)} value={total} />
        <div className="grid gap-3">
          <ButtonLink href={proofUrl} variant="whatsapp">
            {t(text.sendProof)}
          </ButtonLink>
          <Button variant="outline" onClick={check} disabled={!!busy}>
            {busy || t(text.check)}
          </Button>
        </div>
      </>
    );
  };

  return (
    <section className="mt-4 rounded-2xl bg-white p-[clamp(20px,2.4vw,28px)] text-ink">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-[26px]/[1.1] font-extrabold tracking-[-.035em] text-ocean">{t(text.title)}</h3>
        <SegmentedControl
          label={t(text.method)}
          size="sm"
          value={method}
          onChange={choose}
          options={[
            { value: "qris", label: t(text.qris) },
            { value: "transfer", label: t(text.transfer) },
          ]}
          className="bg-mist"
        />
      </div>
      {(error || notice) && (
        <p
          role={error ? "alert" : "status"}
          className={
            error
              ? "mb-4 rounded-xl bg-[#fbe9e7] px-4 py-3 font-semibold text-[#8c1d18]"
              : "mb-4 rounded-xl bg-[#ffe9c7] px-4 py-3 font-semibold text-[#6b3f00]"
          }
        >
          {error || notice}
        </p>
      )}
      {body()}
    </section>
  );
}
