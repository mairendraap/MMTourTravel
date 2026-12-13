"use client";

import { BigCounter } from "@/components/ui/big-counter";
import { Button } from "@/components/ui/button";
import { useAmount } from "@/features/booking/shared/use-amount";
import { useBooking } from "@/hooks/use-booking";
import { useLang } from "@/hooks/use-lang";
import { formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";
import { Crowd } from "../crowd";
import { Panel, PanelAmount, PanelFooter } from "./panel";

const text = { next: loc("Isi data pemesan", "Add your details") };

/** Jumlah orang (paket wisata) atau jumlah hari (sewa alat). */
export function AmountPanel({ onFinish }: { onFinish: () => void }) {
  const { t } = useLang();
  const { booking, summary } = useBooking();
  const amount = useAmount();

  const unitPrice = summary.isGear ? summary.gearPerDay : summary.tour.pricePerPerson;

  return (
    <Panel>
      <BigCounter value={amount.value} label={amount.title} onChange={amount.change} />
      {!summary.isGear && <Crowd count={booking.people} />}
      <p className="mt-3 max-w-115 text-slate">{amount.hint}</p>
      <PanelFooter>
        <span>
          {formatRupiah(unitPrice)} × {summary.amountLabel}
          <br />
          <PanelAmount>{formatRupiah(unitPrice * amount.value)}</PanelAmount>
        </span>
        <Button onClick={onFinish} className="min-h-12 px-6">
          {t(text.next)}
        </Button>
      </PanelFooter>
    </Panel>
  );
}
