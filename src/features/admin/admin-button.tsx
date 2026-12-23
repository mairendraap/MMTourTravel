"use client";

import { LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { useLang } from "@/hooks/use-lang";
import { cn } from "@/lib/cn";
import { loc } from "@/lib/localized";
import { useAdminStore } from "@/stores/admin-store";

const text = {
  login: loc("Masuk admin", "Admin login"),
  edit: loc("Nyalakan mode edit", "Turn on editing"),
  view: loc("Matikan mode edit", "Turn off editing"),
};

/** Ikon gembok di navbar. Sebelum login membuka isian PIN, sesudahnya menyalakan dan mematikan mode edit. */
export function AdminButton({ className }: { className?: string }) {
  const { t } = useLang();
  const { admin, editing } = useAdminStore();
  const label = t(!admin ? text.login : editing ? text.view : text.edit);
  const Icon = admin ? LockKeyholeOpen : LockKeyhole;

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={admin ? editing : undefined}
      onClick={() => useAdminStore.setState(admin ? { editing: !editing } : { loginOpen: true })}
      className={cn(
        "grid size-11 flex-none place-items-center rounded-full text-ocean transition-colors duration-300 hover:bg-mist",
        admin && editing && "bg-sunrise text-ink hover:bg-[#ffae45]",
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-4.5" strokeWidth={2.4} />
    </button>
  );
}
