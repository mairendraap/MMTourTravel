import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

interface Props {
  children: ReactNode;
  /** Sobekan oranye di ujung kanan, biasanya tombol utama */
  stub?: ReactNode;
  label: string;
  className?: string;
}

/**
 * Batang melayang berbentuk tiket. Dipakai navbar atas dan menu bawah ponsel.
 * Tinggi lewat `--bar`, lebar sobekan lewat `--stub`.
 */
export function TicketBar({ children, stub, label, className }: Props) {
  return (
    <nav
      aria-label={label}
      className={cn("drop-shadow-[0_8px_20px_rgb(15_31_42/.2)]", className)}
      style={{ "--notch-size": "8px" } as CSSProperties}
    >
      <div className={cn("flex h-(--bar) overflow-hidden rounded-2xl bg-white text-ink", stub && "ticket-notches")}>
        <div className="flex min-w-0 flex-1 items-center">{children}</div>
        {stub && (
          <div className="flex w-(--stub) flex-none border-l-2 border-dashed border-ink/35 bg-sunrise">{stub}</div>
        )}
      </div>
    </nav>
  );
}
