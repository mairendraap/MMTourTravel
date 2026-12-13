import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="px-gutter flex min-h-screen flex-col items-start justify-center gap-8 bg-sunrise">
      <h1 className="text-[min(12vw,118px)]/[.98] font-extrabold tracking-[-.06em] text-ocean">
        Jalurnya buntu.
      </h1>
      <p className="max-w-[30em] text-lg">
        Halaman ini tidak ada. <span lang="en">This page does not exist.</span>
      </p>
      <ButtonLink href="/" variant="dark">
        Kembali ke beranda
      </ButtonLink>
    </main>
  );
}
