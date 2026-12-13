"use client";

import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { PaymentBox, type PaymentMethodProps } from "./payment-box";

const text = {
  title: loc("Kartu debit atau kredit", "Debit or credit card"),
  description: loc(
    "Nomor kartu diisi di halaman aman Doku / Midtrans, bukan di situs ini.",
    "You enter your card number on the secure Doku / Midtrans page, not on this site.",
  ),
  open: loc("Buka halaman kartu", "Open the card page"),
};

export function CardMethod({ onConfirm }: PaymentMethodProps) {
  const { t } = useLang();
  return (
    <PaymentBox
      title={t(text.title)}
      description={t(text.description)}
      action={t(text.open)}
      onConfirm={onConfirm}
    />
  );
}
