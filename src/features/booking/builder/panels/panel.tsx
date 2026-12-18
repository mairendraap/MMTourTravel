import type { ReactNode } from "react";

/** Kotak putih yang muncul saat salah satu bagian kalimat dibuka. */
export function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="mt-[clamp(18px,2vw,30px)] mb-67.5 w-full rounded-2xl bg-white p-4 text-ink md:mb-10 md:w-fit md:max-w-full md:p-5">
      {children}
    </div>
  );
}

export function PanelFooter({ children }: { children: ReactNode }) {
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t-2 border-ocean pt-4 text-slate">
      {children}
    </div>
  );
}

export function PanelAmount({ children }: { children: ReactNode }) {
  return (
    <strong className="font-display text-2xl font-extrabold tracking-[-.035em] whitespace-nowrap text-ocean">
      {children}
    </strong>
  );
}
