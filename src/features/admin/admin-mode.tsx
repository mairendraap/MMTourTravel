"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { ADMIN_HINT_COOKIE } from "@/lib/admin-hint";
import { useAdminStore } from "@/stores/admin-store";

// Hanya diunduh saat dibutuhkan, supaya pengunjung biasa tidak ikut memuat kode admin.
const LoginDialog = dynamic(() => import("./login-dialog").then((module) => module.LoginDialog), { ssr: false });
const AdminBar = dynamic(() => import("./admin-bar").then((module) => module.AdminBar), { ssr: false });
const EditorSheet = dynamic(() => import("./editor-sheet").then((module) => module.EditorSheet), { ssr: false });

/** Mode admin: login, bilah admin, dan panel edit. Halaman Isi website punya kepala sendiri, jadi memakai `bar={false}`. */
export function AdminMode({ bar = true }: { bar?: boolean }) {
  const { admin, loginOpen, target } = useAdminStore();

  useEffect(() => {
    if (!document.cookie.includes(`${ADMIN_HINT_COOKIE}=1`)) return;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((response) => response.json())
      .then((session: { admin: boolean }) => useAdminStore.setState({ admin: session.admin }))
      .catch(() => undefined);
  }, []);

  return (
    <>
      {admin && bar && <AdminBar />}
      {target && <EditorSheet key={`${target.section}-${target.id}`} target={target} />}
      {loginOpen && <LoginDialog />}
    </>
  );
}
