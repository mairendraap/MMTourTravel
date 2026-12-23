import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { ContentProvider } from "@/components/providers/content-provider";
import { StoreHydrator } from "@/components/providers/store-hydrator";
import { site } from "@/content/site";
import { getPublicCatalog } from "@/lib/catalog/sheet-catalog";
import { getPublicContentRows } from "@/lib/content/sheet-content";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.description.id,
};

// Katalog alat dan isi yang diedit admin dibaca dari Google Sheets. Halaman disusun ulang paling lama tiap 60 detik.
export const revalidate = 60;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [catalog, rows] = await Promise.all([getPublicCatalog(), getPublicContentRows()]);

  return (
    <html lang="id" data-scroll-behavior="smooth" className={`${inter.variable} ${jakarta.variable}`}>
      <body>
        <ContentProvider catalog={catalog} rows={rows}>
          <StoreHydrator />
          {children}
        </ContentProvider>
      </body>
    </html>
  );
}
