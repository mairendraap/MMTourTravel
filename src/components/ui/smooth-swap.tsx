"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

const LEAVE_MS = 160;

interface Props<T extends string | number> {
  /** Isi mana yang tampil. `null` berarti tertutup. */
  id: T | null;
  children: (id: T) => ReactNode;
  className?: string;
}

/**
 * Mengganti isi dengan halus: isi lama memudar, tingginya menyesuaikan, isi baru masuk.
 * Dipakai untuk panel pilihan, langkah form, dan cara bayar.
 */
export function SmoothSwap<T extends string | number>({ id, children, className }: Props<T>) {
  const [shownId, setShownId] = useState(id);
  const [height, setHeight] = useState<number>();
  const contentRef = useRef<HTMLDivElement>(null);
  const leaving = id !== shownId;

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setShownId(id), shownId === null ? 0 : LEAVE_MS);
    return () => clearTimeout(timer);
  }, [id, leaving, shownId]);

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const observer = new ResizeObserver(() => setHeight(content.offsetHeight));
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={cn("overflow-clip transition-[height] duration-450 ease-glide [overflow-clip-margin:10px]", className)}
      style={{ height }}
    >
      <div ref={contentRef} className="flow-root">
        {shownId !== null && (
          <div
            key={shownId}
            inert={leaving}
            className={cn(
              "flow-root animate-swap-in transition-[opacity,translate] duration-160",
              leaving && "-translate-y-1.5 opacity-0",
            )}
          >
            {children(shownId)}
          </div>
        )}
      </div>
    </div>
  );
}
