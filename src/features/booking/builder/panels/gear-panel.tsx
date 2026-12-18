"use client";

import { Button } from "@/components/ui/button";
import { useBooking } from "@/hooks/use-booking";
import { useLang } from "@/hooks/use-lang";
import { formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";
import { useBookingStore } from "@/stores/booking-store";
import { GearShelf } from "../gear-shelf";
import { Panel, PanelAmount, PanelFooter } from "./panel";

const text = {
  perDay: loc("per hari", "per day"),
  next: loc("Pilih tanggal", "Choose a date"),
};

export function GearPanel() {
  const { t } = useLang();
  const { summary } = useBooking();
  const setOpenSlot = useBookingStore((state) => state.setOpenSlot);

  return (
    <Panel>
      <GearShelf compact />
      <PanelFooter>
        <span>
          <PanelAmount>{formatRupiah(summary.gearPerDay)}</PanelAmount> {t(text.perDay)}
        </span>
        <Button onClick={() => setOpenSlot("when")} className="min-h-12 px-6">
          {t(text.next)}
        </Button>
      </PanelFooter>
    </Panel>
  );
}
