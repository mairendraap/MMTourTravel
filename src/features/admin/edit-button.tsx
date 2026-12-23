"use client";

import { Pencil, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { openEditor, useEditing, type EditTarget } from "@/stores/admin-store";

interface Props {
  target: EditTarget;
  children: string;
  className?: string;
}

/** Tombol edit di samping data yang bisa diubah. Hanya tampil di mode edit. */
export function EditButton({ target, children, className }: Props) {
  const editing = useEditing();
  if (!editing) return null;
  const Icon = target.id === undefined ? Plus : Pencil;

  return (
    <button
      type="button"
      onClick={() => openEditor(target)}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-sunrise px-4.5 text-[15px]/none font-bold text-ink transition-colors duration-200 hover:bg-[#ffae45]",
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-4 flex-none" strokeWidth={2.6} />
      {children}
    </button>
  );
}
