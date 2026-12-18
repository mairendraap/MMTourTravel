"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

/** Properti yang diterima semua cara bayar. */
export interface PaymentMethodProps {
  total: string;
  onConfirm: () => void;
}

interface BoxProps {
  title: string;
  description: string;
  action: string;
  onConfirm: () => void;
  children?: ReactNode;
  /** Tombol mati dan berteks lain selama permintaan ke server berjalan */
  busy?: string | false;
  /** Tombol atau tautan tambahan di bawah tombol utama */
  extra?: ReactNode;
}

export function PaymentBox({ title, description, action, onConfirm, children, busy, extra }: BoxProps) {
  return (
    <section className="flex min-h-130 flex-col rounded-2xl bg-white p-7 text-ink">
      <h2 className="mb-2 text-[28px]/[1.1] font-extrabold tracking-[-.035em] text-ocean">{title}</h2>
      <p className="text-slate">{description}</p>
      {children}
      <Button onClick={onConfirm} disabled={!!busy} aria-busy={!!busy} className="mt-auto">
        {busy || action}
      </Button>
      {extra}
    </section>
  );
}

interface ChipProps {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}

export function ChipGroup({ options, value, onChange }: ChipProps) {
  return (
    <div className="my-5 flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          aria-pressed={option === value}
          className={cn(
            "min-h-11 rounded-lg px-4.5 font-bold",
            option === value ? "bg-ocean text-white" : "bg-mist text-ocean",
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export function PaymentDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="mb-5 rounded-xl bg-sand px-5 py-4.5">
      <span className="text-sm text-slate">{label}</span>
      <strong className="block font-display text-[clamp(22px,2.2vw,28px)] font-extrabold tracking-[-.02em] text-ocean tabular-nums">
        {value}
      </strong>
    </div>
  );
}
