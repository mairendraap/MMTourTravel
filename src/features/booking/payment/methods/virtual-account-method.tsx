"use client";

import { useState } from "react";
import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { ChipGroup, PaymentBox, PaymentDetail, type PaymentMethodProps } from "./payment-box";
import { checkStatus } from "./text";

const BANKS = ["BCA", "BNI", "BRI", "Mandiri"];
/** TODO: nomor asli datang dari Doku / Midtrans. */
const SAMPLE_ACCOUNT = "0000 0000 0000 0004";

const text = {
  title: loc("Transfer ke nomor ini", "Transfer to this number"),
  description: loc(
    "Pilih bank Anda. Nominalnya harus sama persis.",
    "Choose your bank. The amount must match exactly.",
  ),
  sample: loc("(contoh)", "(sample)"),
  amount: loc("Jumlah", "Amount"),
};

export function VirtualAccountMethod({ total, onConfirm }: PaymentMethodProps) {
  const { t } = useLang();
  const [bank, setBank] = useState(BANKS[0]);

  return (
    <PaymentBox
      title={t(text.title)}
      description={t(text.description)}
      action={t(checkStatus)}
      onConfirm={onConfirm}
    >
      <ChipGroup options={BANKS} value={bank} onChange={setBank} />
      <PaymentDetail label={`Virtual account ${bank} ${t(text.sample)}`} value={SAMPLE_ACCOUNT} />
      <PaymentDetail label={t(text.amount)} value={total} />
    </PaymentBox>
  );
}
