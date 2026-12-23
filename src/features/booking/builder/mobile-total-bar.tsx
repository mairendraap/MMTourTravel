"use client";

import { Button } from "@/components/ui/button";
import { useBooking } from "@/hooks/use-booking";
import { useLang } from "@/hooks/use-lang";
import { formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";
import type { BookingMode } from "@/types";

const text = {
  fill: loc("Isi data", "Add details"),
  pay: loc("Bayar", "Pay"),
  send: loc("Kirim pesanan", "Send booking"),
  sending: loc("Mengirim…", "Sending…"),
};

interface Props {
  mode: BookingMode;
  sending: boolean;
  complete: boolean;
  onPay: () => void;
  onFillForm: () => void;
}

/** Total yang menempel di bawah layar ponsel. */
export function MobileTotalBar({ mode, sending, complete, onPay, onFillForm }: Props) {
  const { t } = useLang();
  const { summary } = useBooking();

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 bg-white px-5 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom,0px))] shadow-[0_-8px_24px_rgb(11_79_108/.14)] md:hidden">
      <span className="text-sm/[1.2] text-slate">
        Total
        <strong className="block font-display text-[21px] font-extrabold tracking-[-.03em] whitespace-nowrap text-ocean">
          {formatRupiah(summary.total)}
        </strong>
      </span>
      <Button onClick={complete ? onPay : onFillForm} disabled={sending} className="min-h-12 px-5.5">
        {t(!complete ? text.fill : mode === "gear" ? text.pay : sending ? text.sending : text.send)}
      </Button>
    </div>
  );
}
