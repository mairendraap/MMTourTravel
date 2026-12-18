"use client";

import type { ReactNode } from "react";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { loc } from "@/lib/localized";

const text = {
  less: loc("Kurangi", "Decrease"),
  more: loc("Tambah", "Increase"),
};

const variants = {
  /** Di kartu alat landing page */
  card: {
    root: "min-h-12 justify-between bg-mint",
    button: "size-12 bg-forest text-[22px] text-white",
    value: "",
  },
  /** Di rak alat halaman pemesanan */
  shelf: {
    root: "bg-white",
    button: "size-11 bg-forest text-xl text-white",
    value: "min-w-6.5",
  },
  /** Di daftar ringkas */
  soft: {
    root: "bg-mint p-0.5",
    button: "size-11 bg-white text-[22px]",
    value: "min-w-7",
  },
};

interface Props {
  value: ReactNode;
  /** Nama barang untuk pembaca layar */
  label: string;
  onChange: (by: 1 | -1) => void;
  variant?: keyof typeof variants;
  className?: string;
}

export function QuantityStepper({
  value,
  label,
  onChange,
  variant = "card",
  className,
}: Props) {
  const { t } = useLang();
  const style = variants[variant];
  const button = cn("rounded-full", style.button, "leading-none");

  return (
    <div className={cn("flex items-center rounded-full font-bold text-forest", style.root, className)}>
      <button type="button" className={button} onClick={() => onChange(-1)} aria-label={`${t(text.less)} ${label}`}>
        −
      </button>
      <span aria-live="polite" className={cn("text-center", style.value)}>
        {value}
      </span>
      <button type="button" className={button} onClick={() => onChange(1)} aria-label={`${t(text.more)} ${label}`}>
        +
      </button>
    </div>
  );
}
