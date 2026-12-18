import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { ButtonLink } from "@/components/ui/button";
import "./(site)/globals.css";

// Landing dan dashboard punya root layout masing-masing, jadi alamat yang tidak dikenal
// ditangani di sini dengan tampilan landing.
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan",
};

export default function GlobalNotFound() {
  return (
    <html lang="id" className={`${inter.variable} ${jakarta.variable}`}>
      <body>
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
      </body>
    </html>
  );
}
