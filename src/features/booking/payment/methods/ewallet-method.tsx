"use client";

import { useState } from "react";
import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { ChipGroup, PaymentBox, type PaymentMethodProps } from "./payment-box";

const WALLETS = ["GoPay", "OVO", "DANA", "ShopeePay"];

const text = {
  title: loc("Bayar dari aplikasi", "Pay from the app"),
  description: loc(
    "Pilih e-wallet Anda. Aplikasinya terbuka untuk konfirmasi.",
    "Choose your e-wallet. The app opens so you can confirm.",
  ),
  open: loc("Buka", "Open"),
};

export function EwalletMethod({ onConfirm }: PaymentMethodProps) {
  const { t } = useLang();
  const [wallet, setWallet] = useState(WALLETS[0]);

  return (
    <PaymentBox
      title={t(text.title)}
      description={t(text.description)}
      action={`${t(text.open)} ${wallet}`}
      onConfirm={onConfirm}
    >
      <ChipGroup options={WALLETS} value={wallet} onChange={setWallet} />
    </PaymentBox>
  );
}
