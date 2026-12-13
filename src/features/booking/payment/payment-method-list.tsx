"use client";

import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { loc } from "@/lib/localized";

const text = { label: loc("Cara bayar", "Payment method") };

interface Props {
  options: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}

export function PaymentMethodList({ options, value, onChange }: Props) {
  const { t } = useLang();

  return (
    <div
      role="radiogroup"
      aria-label={t(text.label)}
      className="mt-[clamp(28px,4vw,56px)] flex flex-wrap items-start gap-x-5.5 md:flex-col md:flex-nowrap"
    >
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.id)}
            className={cn(
              "min-h-11 py-1.5 text-left text-[26px]/[1.12] font-extrabold tracking-[-.045em] transition-[color,translate] duration-400 ease-spring hover:text-white md:text-[clamp(34px,4vw,56px)]/[1.12]",
              selected
                ? "text-[#ffb653] underline decoration-3 underline-offset-8 md:translate-x-3.5 md:no-underline"
                : "text-[#9ccad6]",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
