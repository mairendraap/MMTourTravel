import type { Metadata } from "next";
import { PageTransition } from "@/components/layout/page-transition";
import { LookupView } from "@/features/booking/lookup/lookup-view";

export const metadata: Metadata = {
  title: "Cek pesanan",
  description: "Cek status pesanan dan bayar dengan kode booking MM Tour Banyuwangi.",
  robots: { index: false },
};

export default async function LookupPage({ searchParams }: { searchParams: Promise<{ kode?: string | string[] }> }) {
  const { kode } = await searchParams;
  const initialCode = (Array.isArray(kode) ? kode[0] : kode)?.slice(0, 20) ?? "";
  return (
    <PageTransition>
      <LookupView initialCode={initialCode} />
    </PageTransition>
  );
}
