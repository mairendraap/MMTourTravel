import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminMode } from "@/features/admin/admin-mode";
import { WebsiteManager } from "@/features/admin/website/website-manager";
import { isAdmin } from "@/lib/admin-auth";

export const metadata: Metadata = { title: "Isi website", robots: { index: false } };

/** Bagian dari dashboard, tapi memakai layout landing supaya datanya dan panel editnya sama. */
export default async function WebsitePage() {
  if (!(await isAdmin())) redirect("/admin/login");
  return (
    <>
      <WebsiteManager />
      <AdminMode bar={false} />
    </>
  );
}
