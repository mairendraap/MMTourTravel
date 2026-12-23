"use client";

import { LayoutDashboard, LogOut } from "lucide-react";
import { useEffect } from "react";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useAdminStore } from "@/stores/admin-store";

const action =
  "inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-[15px] font-semibold whitespace-nowrap transition-colors duration-200 hover:bg-white/15 max-md:w-11 max-md:justify-center max-md:px-0";

/** Bilah gelap di atas halaman, tanda bahwa yang terbuka adalah tampilan admin. */
export function AdminBar() {
  const editing = useAdminStore((state) => state.editing);

  // Navbar melayang dan isi halaman turun setinggi bilah ini (lihat globals.css).
  useEffect(() => {
    document.documentElement.dataset.admin = "";
    return () => {
      delete document.documentElement.dataset.admin;
    };
  }, []);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    useAdminStore.setState({ admin: false, target: null });
  };

  return (
    <div
      role="region"
      aria-label="Mode admin"
      className="px-gutter fixed inset-x-0 top-0 z-40 flex h-(--admin-bar) items-center gap-1 bg-ink text-white max-md:px-3"
    >
      <strong className="mr-3 font-display font-extrabold tracking-[-.02em] whitespace-nowrap max-sm:sr-only">Mode admin</strong>
      <SegmentedControl
        size="sm"
        label="Tampilan halaman"
        options={[
          { value: "edit", label: "Edit" },
          { value: "view", label: "Lihat hasil" },
        ]}
        value={editing ? "edit" : "view"}
        onChange={(value) => useAdminStore.setState({ editing: value === "edit" })}
        className="mr-auto"
      />
      <a href="/admin" className={action}>
        <LayoutDashboard aria-hidden="true" className="size-4.5" />
        <span className="max-md:sr-only">Dashboard</span>
      </a>
      <button type="button" onClick={logout} className={action}>
        <LogOut aria-hidden="true" className="size-4.5" />
        <span className="max-md:sr-only">Keluar</span>
      </button>
    </div>
  );
}
