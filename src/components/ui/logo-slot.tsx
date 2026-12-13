import { cn } from "@/lib/cn";

/** Tempat logo. TODO: ganti isi komponen ini dengan logo asli dari klien. */
export function LogoSlot({ className }: { className?: string }) {
  return (
    <div
      role="img"
      aria-label="Tempat logo MM Tour Banyuwangi"
      className={cn(
        "h-11 w-24 flex-none rounded-lg border-[1.5px] border-dashed border-current opacity-60 xs:w-33",
        className,
      )}
    />
  );
}
