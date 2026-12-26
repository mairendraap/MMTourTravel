import { cn } from "@/lib/cn";

/** Tanda bahwa data ini hanya terlihat oleh admin. */
export const HiddenBadge = ({ className }: { className?: string }) => (
  <span className={cn("inline-block w-fit rounded-full bg-ink px-3 py-1.5 font-sans text-[13px]/none font-semibold text-white", className)}>
    Disembunyikan
  </span>
);
