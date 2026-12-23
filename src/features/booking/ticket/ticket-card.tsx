"use client";

import type { CSSProperties } from "react";
import { CopyCode } from "@/components/ui/copy-code";
import { bookingStatus } from "@/features/booking/shared/booking-status";
import { TicketPoster } from "@/features/booking/shared/ticket-poster";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { loc } from "@/lib/localized";
import type { BookingMode, Localized, PackageId } from "@/types";

const text = { code: loc("Kode booking", "Booking code") };

interface Props {
  mode: BookingMode;
  packageId: PackageId;
  title: string;
  facts: { label: Localized; value: string }[];
  status: keyof typeof bookingStatus;
  code: string;
  total: number;
}

/** Tiket dengan sobekan berisi status, kode booking, dan total. */
export function TicketCard({ mode, packageId, title, facts, status, code, total }: Props) {
  const { t } = useLang();
  const { label, badge } = bookingStatus[status];

  return (
    <div
      className="relative grid max-w-295 animate-ticket-slide overflow-hidden rounded-2xl bg-white text-ink sm:grid-cols-[minmax(0,240px)_minmax(0,1fr)] lg:ticket-notches lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)_var(--stub)]"
      style={{ "--stub": "264px" } as CSSProperties}
    >
      <TicketPoster variant="pass" mode={mode} packageId={packageId} />
      <div className="px-5.5 py-6 sm:px-8 sm:py-7.5">
        <h2 className="text-[clamp(26px,2.6vw,36px)]/[1.05] font-extrabold tracking-[-.04em] text-ocean">{title}</h2>
        <dl className="mt-5.5 grid grid-cols-2 gap-x-6 gap-y-4">
          {facts.map((fact) => (
            <div key={fact.label.id}>
              <dt className="text-sm text-slate">{t(fact.label)}</dt>
              <dd className="font-semibold wrap-anywhere">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-6 border-t-2 border-dashed border-[#8c9aa0] p-5.5 sm:col-span-full sm:px-6 sm:py-7.5 lg:col-span-1 lg:flex-col lg:items-stretch lg:border-t-0 lg:border-l-2">
        <span role="status" className={cn("rounded-full px-3.5 py-2 text-[15px]/[1.3] font-bold lg:self-start", badge)}>
          {t(label)}
        </span>
        {code && (
          <div className="flex flex-wrap items-end justify-between gap-3.5 max-lg:order-first max-lg:w-full">
            <div>
              <span className="text-sm text-slate">{t(text.code)}</span>
              {/* Kode dari kasir panjang (RNT-1234567-2612): satu baris di ponsel, dipecah di sobekan yang sempit. */}
              <strong className="block font-display text-[clamp(24px,7vw,36px)]/[1] font-extrabold tracking-[-.045em] whitespace-nowrap text-ocean lg:text-[clamp(28px,3vw,40px)]/[.95]">
                {code.split("-").map((part, index, parts) => (
                  <span key={index} className="lg:block">
                    {part}
                    {index < parts.length - 1 && <span className="lg:sr-only">-</span>}
                  </span>
                ))}
              </strong>
            </div>
            <CopyCode code={code} />
          </div>
        )}
        <div>
          <span className="text-sm text-slate">Total</span>
          <strong className="block font-display text-[22px] font-extrabold tracking-[-.03em] whitespace-nowrap">
            {formatRupiah(total)}
          </strong>
        </div>
      </div>
    </div>
  );
}
