import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { CatalogProvider } from "@/components/providers/catalog-provider";
import { StoreHydrator } from "@/components/providers/store-hydrator";
import { site } from "@/content/site";
import { getPublicCatalog } from "@/lib/catalog/sheet-catalog";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.description.id,
};

// Katalog alat dibaca dari Google Sheets. Halaman disusun ulang paling lama tiap 60 detik.
export const revalidate = 60;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const catalog = await getPublicCatalog();

  return (
    <html lang="id" data-scroll-behavior="smooth" className={`${inter.variable} ${jakarta.variable}`}>
      <body>
        <CatalogProvider catalog={catalog}>
          <StoreHydrator />
          {children}
        </CatalogProvider>
      </body>
    </html>
  );
}
