"use client";

import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { PaymentBox, type PaymentMethodProps } from "./payment-box";
import { QrSample } from "./qr-sample";
import { checkStatus } from "./text";

const text = {
  title: loc("Pindai, lalu bayar", "Scan, then pay"),
  description: loc(
    "Buka aplikasi bank atau e-wallet apa pun yang mendukung QRIS.",
    "Open any bank or e-wallet app that supports QRIS.",
  ),
};

export function QrisMethod({ onConfirm }: PaymentMethodProps) {
  const { t } = useLang();
  return (
    <PaymentBox
      title={t(text.title)}
      description={t(text.description)}
      action={t(checkStatus)}
      onConfirm={onConfirm}
    >
      <QrSample />
    </PaymentBox>
  );
}
