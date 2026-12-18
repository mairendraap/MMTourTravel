"use client";

import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { loc } from "@/lib/localized";

const text = {
  less: loc("Kurangi", "Decrease"),
  more: loc("Tambah", "Increase"),
};

interface Props {
  value: number;
  label: string;
  onChange: (by: 1 | -1) => void;
  className?: string;
}

/** Penghitung berangka besar untuk jumlah orang atau hari. */
export function BigCounter({ value, label, onChange, className }: Props) {
  const { t } = useLang();
  const button = "size-14 flex-none rounded-full border-2 border-ocean text-[26px] leading-none";

  return (
    <div className="flex items-center gap-5 text-ocean">
      <button type="button" className={button} onClick={() => onChange(-1)} aria-label={`${t(text.less)} ${label}`}>
        −
      </button>
      <span
        aria-live="polite"
        className={cn(
          "min-w-[1.15em] text-center font-display text-[88px] font-extrabold tracking-[-.05em]",
          className,
          "leading-none",
        )}
      >
        {value}
      </span>
      <button type="button" className={button} onClick={() => onChange(1)} aria-label={`${t(text.more)} ${label}`}>
        +
      </button>
    </div>
  );
}
