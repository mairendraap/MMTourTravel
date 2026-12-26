"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { CopyCode } from "@/components/ui/copy-code";
import { SmoothSwap } from "@/components/ui/smooth-swap";
import { BookingNav } from "@/features/booking/shared/booking-nav";
import { useBooking } from "@/hooks/use-booking";
import { useLang } from "@/hooks/use-lang";
import { formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";
import {
  createGearOrder,
  fetchPaymentState,
  PaymentError,
  preparePayment,
  type PaymentInfo,
  type PaymentMethodId,
} from "@/lib/payment";
import { saveLastCode } from "@/lib/saved-lookup";
import { whatsappLink } from "@/lib/whatsapp";
import { orderKey, selectPlacedOrder, useBookingStore } from "@/stores/booking-store";
import { PaymentBox, PaymentDetail } from "./methods/payment-box";
import { checkStatus } from "./methods/text";
import { PaymentMethodList } from "./payment-method-list";

const text = {
  code: loc("Kode booking Anda", "Your booking code"),
  keep: loc(
    "Simpan kode ini. Kalau halaman tertutup, buka lagi lewat menu Cek pesanan untuk membayar dan melihat tiket.",
    "Keep this code. If you close this page, use it under My booking to pay and see your ticket.",
  ),
  secure: loc("QRIS diproses aman lewat Midtrans.", "QRIS is processed securely by Midtrans."),
  placeTitle: loc("Kunci pesanan Anda", "Lock in your booking"),
  placeDescription: loc(
    "Alatnya kami tahan atas nama Anda dan kode booking langsung keluar. Setelah itu tinggal bayar.",
    "We hold the gear in your name and give you a booking code. Then you just pay.",
  ),
  placeQris: loc("Pesan dan tampilkan QRIS", "Book and show QRIS"),
  placeTransfer: loc("Pesan dan lihat rekening", "Book and see the account"),
  placing: loc("Membuat pesanan…", "Booking…"),
  preparing: loc("Menyiapkan pembayaran…", "Preparing payment…"),
  checking: loc("Mengecek…", "Checking…"),
  retry: loc("Coba lagi", "Try again"),
  qrisTitle: loc("Pindai, lalu bayar", "Scan, then pay"),
  qrisDescription: loc(
    "Buka aplikasi bank atau e-wallet apa pun yang mendukung QRIS. Halaman ini pindah sendiri setelah pembayaran masuk.",
    "Open any bank or e-wallet app that supports QRIS. This page moves on by itself once the payment arrives.",
  ),
  qrAlt: loc("Kode QRIS untuk membayar pesanan ini", "QRIS code to pay for this booking"),
  newQr: loc("Buat QR baru", "Make a new QR"),
  expired: loc("QR sudah kedaluwarsa atau dibatalkan. Buat QR baru untuk membayar.", "The QR expired or was cancelled. Make a new one to pay."),
  qrisOffTitle: loc("QRIS belum aktif", "QRIS isn't active yet"),
  qrisOffDescription: loc(
    "Pembayaran QRIS sedang disiapkan. Untuk sekarang bayar lewat transfer bank, atau konfirmasi lewat WhatsApp.",
    "QRIS payments are being set up. For now pay by bank transfer, or confirm on WhatsApp.",
  ),
  useTransfer: loc("Bayar lewat transfer", "Pay by transfer"),
  transferTitle: loc("Transfer ke rekening ini", "Transfer to this account"),
  transferDescription: loc(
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
  proofMessage: loc(
    "Halo MM Tour Banyuwangi, saya sudah transfer untuk pesanan {code} sebesar {total}. Bukti transfer saya lampirkan.",
    "Hello MM Tour Banyuwangi, I have transferred {total} for booking {code}. My receipt is attached.",
  ),
};

const methods = [
  { id: "qris", label: loc("QRIS", "QRIS") },
  { id: "transfer", label: loc("Transfer bank", "Bank transfer") },
] as const;

/** Cek otomatis selama QR tampil. */
const POLL_MS = 6000;

/** Pembayaran sewa alat: membuat pesanan di server, lalu QRIS (Midtrans) atau transfer bank. */
export function GearPayment() {
  const { t } = useLang();
  const { booking, summary } = useBooking();
  const order = useBookingStore(selectPlacedOrder);
  const setOrder = useBookingStore((state) => state.setOrder);
  const setStatus = useBookingStore((state) => state.setStatus);

  const [method, setMethod] = useState<PaymentMethodId>("qris");
  const [info, setInfo] = useState<PaymentInfo | null>(null);
  const [busy, setBusy] = useState<string | false>(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const total = formatRupiah(order?.total ?? summary.total);

  const showError = (cause: unknown) =>
    setError(cause instanceof PaymentError ? cause.message : t(loc("Terjadi kesalahan. Coba lagi.", "Something went wrong. Try again.")));

  const prepare = async (orderId: string, chosen: PaymentMethodId) => {
    setBusy(t(text.preparing));
    setError("");
    setNotice("");
    try {
      const next = await preparePayment(orderId, chosen);
      if (next.paid) setStatus("paid");
      else setInfo(next);
    } catch (cause) {
      setInfo(null);
      showError(cause);
    } finally {
      setBusy(false);
    }
  };

  // Pesanan sudah ada (baru dibuat, halaman dimuat ulang, atau kembali dari tiket): siapkan cara bayarnya.
  // Satu kali per pesanan dan cara bayar, supaya tidak membuat QR Midtrans berulang.
  const orderId = order?.id;
  const requested = useRef("");
  const onPaymentNeeded = useEffectEvent((id: string, chosen: PaymentMethodId) => void prepare(id, chosen));
  useEffect(() => {
    if (!orderId) return;
    const key = `${orderId}:${method}`;
    if (requested.current === key) return;
    requested.current = key;
    onPaymentNeeded(orderId, method);
  }, [orderId, method]);

  // Selama QR tampil, cek status berkala supaya halaman pindah sendiri setelah dibayar.
  const ref = info?.method === "qris" ? info.midtransOrderId : undefined;
  const onPoll = useEffectEvent(async (id: string, midtransOrderId: string) => {
    const state = await fetchPaymentState(id, midtransOrderId).catch(() => "pending" as const);
    if (state === "paid") setStatus("paid");
    if (state === "failed") {
      setInfo(null);
      setError(t(text.expired));
    }
  });
  useEffect(() => {
    if (!orderId || !ref) return;
    const timer = setInterval(() => void onPoll(orderId, ref), POLL_MS);
    return () => clearInterval(timer);
  }, [orderId, ref]);

  const choose = (id: string) => {
    if (id === method) return;
    setMethod(id as PaymentMethodId);
    setInfo(null);
    setError("");
    setNotice("");
  };

  // Klik kedua bisa datang sebelum tombol sempat nonaktif.
  const placing = useRef(false);
  const place = async () => {
    if (placing.current) return;
    placing.current = true;
    setBusy(t(text.placing));
    setError("");
    try {
      const placed = await createGearOrder(booking);
      // Menyimpan pesanan memicu efek di atas untuk menyiapkan QR atau rekening.
      setOrder({ ...placed, key: orderKey(booking) });
      saveLastCode(placed.id);
    } catch (cause) {
      showError(cause);
      setBusy(false);
    } finally {
      placing.current = false;
    }
  };

  const check = async () => {
    if (!order) return;
    setBusy(t(text.checking));
    setError("");
    setNotice("");
    try {
      const state = await fetchPaymentState(order.id, ref);
      if (state === "paid") setStatus("paid");
      else if (state === "failed") {
        setInfo(null);
        setError(t(text.expired));
      } else setNotice(t(text.notYet));
    } catch (cause) {
      showError(cause);
    } finally {
      setBusy(false);
    }
  };

  const proofUrl = whatsappLink(
    t(text.proofMessage).replace("{code}", order?.id ?? "").replace("{total}", total),
  );

  const renderBox = () => {
    if (!order) {
      return (
        <PaymentBox
          title={t(text.placeTitle)}
          description={t(text.placeDescription)}
          action={t(method === "qris" ? text.placeQris : text.placeTransfer)}
          onConfirm={place}
          busy={busy}
        >
          <div className="my-5">
            <PaymentDetail label={t(text.amount)} value={total} />
          </div>
        </PaymentBox>
      );
    }

    if (!info) {
      return (
        <PaymentBox
          title={t(method === "qris" ? text.qrisTitle : text.transferTitle)}
          description={error ? "" : t(text.preparing)}
          action={t(method === "qris" && error ? text.newQr : text.retry)}
          onConfirm={() => prepare(order.id, method)}
          busy={busy}
        />
      );
    }

    if (info.method === "qris" && info.unavailable) {
      return (
        <PaymentBox
          title={t(text.qrisOffTitle)}
          description={t(text.qrisOffDescription)}
          action={t(text.useTransfer)}
          onConfirm={() => choose("transfer")}
          busy={busy}
        />
      );
    }

    if (info.method === "qris") {
      return (
        <PaymentBox
          title={t(text.qrisTitle)}
          description={t(text.qrisDescription)}
          action={t(checkStatus)}
          onConfirm={check}
          busy={busy}
        >
          {/* Gambar QR dari Midtrans, alamatnya berubah tiap transaksi. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={info.qrCodeUrl} alt={t(text.qrAlt)} className="mx-auto my-5.5 block aspect-square w-full max-w-68" />
        </PaymentBox>
      );
    }

    const bank = info.bank;
    return (
      <PaymentBox
        title={t(text.transferTitle)}
        description={t(text.transferDescription)}
        action={t(checkStatus)}
        onConfirm={check}
        busy={busy}
        extra={
          <ButtonLink href={proofUrl} variant="whatsapp" onClick={() => setStatus("waiting")} className="mt-3">
            {t(text.sendProof)}
          </ButtonLink>
        }
      >
        <div className="my-5">
          <PaymentDetail
            label={[bank?.bank, t(text.account)].filter(Boolean).join(" · ")}
            value={bank?.ready ? bank.number : t(text.accountMissing)}
          />
          {bank?.owner && <PaymentDetail label={t(text.owner)} value={bank.owner} />}
          <PaymentDetail label={t(text.amount)} value={total} />
        </div>
      </PaymentBox>
    );
  };

  return (
    <main className="px-gutter min-h-screen bg-ocean pb-24 text-white">
      <BookingNav back="edit" />
      <div className="grid items-start gap-[clamp(32px,6vw,96px)] pt-[clamp(12px,2vw,28px)] md:grid-cols-[minmax(0,1fr)_minmax(320px,460px)]">
        <div className="@container min-w-0">
          <h1
            className="-ml-[.04em] leading-[.95] font-extrabold tracking-[-.065em] whitespace-nowrap"
            style={{ fontSize: `min(146px, calc(100cqw / ${(total.length * 0.57).toFixed(2)}))` }}
          >
            {total}
          </h1>
          <p className="mt-4.5 max-w-[32em] text-lg/[1.6] text-[#d3e4ea]">
            {summary.title}. {summary.when}.
          </p>
          {order && (
            <div className="mt-6 max-w-130 animate-swap-in rounded-2xl bg-white px-5 py-4.5 text-ink">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                <div>
                  <span className="text-sm text-slate">{t(text.code)}</span>
                  <strong className="block font-display text-[clamp(22px,2.4vw,30px)]/[1.1] font-extrabold tracking-[-.035em] text-ocean">
                    {order.id}
                  </strong>
                </div>
                <CopyCode code={order.id} />
              </div>
              <p className="mt-3 text-[15px]/[1.5] text-slate">{t(text.keep)}</p>
            </div>
          )}
          <PaymentMethodList
            options={methods.map(({ id, label }) => ({ id, label: t(label) }))}
            value={method}
            onChange={choose}
          />
        </div>
        <div className="min-w-0">
          {(error || notice) && (
            <p
              role={error ? "alert" : "status"}
              className={
                error
                  ? "mb-3 rounded-xl bg-[#fbe9e7] px-4.5 py-3.5 font-semibold text-[#8c1d18]"
                  : "mb-3 rounded-xl bg-[#ffe9c7] px-4.5 py-3.5 font-semibold text-[#6b3f00]"
              }
            >
              {error || notice}
            </p>
          )}
          <SmoothSwap id={`${method}-${order ? "placed" : "new"}-${info ? "ready" : "wait"}`}>{() => renderBox()}</SmoothSwap>
          {method === "qris" && <p className="mt-4 text-sm text-[#d3e4ea]">{t(text.secure)}</p>}
        </div>
      </div>
    </main>
  );
}
