import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Buka-tutup dengan tinggi yang bergerak halus. */
export function Collapse({ id, open, children }: { id?: string; open: boolean; children: ReactNode }) {
  return (
    <div
      id={id}
      inert={!open}
      className={cn(
        "grid transition-[grid-template-rows,opacity,visibility] duration-450 ease-glide",
        open ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr] opacity-0",
      )}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
