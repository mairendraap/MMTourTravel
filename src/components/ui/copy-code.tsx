"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { loc } from "@/lib/localized";

const text = {
  copy: loc("Salin kode", "Copy code"),
  copied: loc("Tersalin", "Copied"),
  failed: loc("Tekan lama kodenya untuk menyalin", "Press and hold the code to copy"),
};

/** Cara lama, untuk browser di dalam aplikasi lain (Instagram, Facebook) yang menolak akses papan klip. */
const copyWithSelection = (value: string) => {
  const field = document.createElement("textarea");
  field.value = value;
  field.readOnly = true;
  field.style.cssText = "position:fixed;top:0;opacity:0";
  document.body.append(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  return copied;
};

/** Tombol salin kode booking. */
export function CopyCode({ code, className }: { code: string; className?: string }) {
  const { t } = useLang();
  const [result, setResult] = useState<"copied" | "failed" | null>(null);
  const Icon = result === "copied" ? Check : Copy;

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), 2500);
    return () => clearTimeout(timer);
  }, [result]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setResult("copied");
    } catch {
      setResult(copyWithSelection(code) ? "copied" : "failed");
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-mist px-4.5 text-[15px]/[1.2] font-bold text-ocean transition-colors duration-300 hover:bg-sky",
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-4.5 flex-none" />
      <span aria-live="polite">{t(text[result ?? "copy"])}</span>
    </button>
  );
}
