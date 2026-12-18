"use client";

import Link from "next/link";
import { SectionLink } from "@/components/layout/section-link";
import { TicketBar } from "@/components/layout/ticket-bar";
import { LanguageSwitch } from "@/components/ui/language-switch";
import { Logo } from "@/components/ui/logo";
import { navigation } from "@/content/navigation";
import { useActiveSection } from "@/hooks/use-active-section";
import { useLang } from "@/hooks/use-lang";
import { formatItems } from "@/lib/format";
import { loc } from "@/lib/localized";
import { useBookingStore } from "@/stores/booking-store";

const text = {
  top: loc("Utama", "Main"),
  bottom: loc("Menu bawah", "Bottom menu"),
  book: loc("Pesan", "Book"),
};

const sectionIds = navigation.map((item) => item.href.slice(1));

/** Navbar landing page: tiket melayang di atas, dan menu kedua di bawah layar ponsel. */
export function SiteNav() {
  const { lang, t } = useLang();
  const active = useActiveSection(sectionIds);
  const cart = useBookingStore((state) => state.cart);
  const gearCount = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);

  const links = (place: "top" | "bottom") =>
    navigation
      .filter((item) => place === "top" || item.shortLabel)
      .map((item) => (
        <SectionLink
          key={item.href}
          href={item.href}
          active={`#${active}` === item.href}
          className={place === "top" ? "px-2.5 lg:px-4 xl:px-5.5" : "flex-1 px-1 text-[15px]"}
        >
          {t(place === "bottom" ? item.shortLabel! : item.label)}
        </SectionLink>
      ));

  const book = (
    <Link
      href="/pesan"
      transitionTypes={["nav-forward"]}
      className="flex flex-1 flex-col items-center justify-center font-display text-[17px]/[1.2] font-extrabold tracking-[-.02em] transition-colors duration-300 hover:bg-[#ffae45]"
    >
      {t(text.book)}
      {gearCount > 0 && (
        <span key={gearCount} className="animate-swap-in font-sans text-[13px]/[1.3] font-semibold tracking-normal">
          {formatItems(gearCount, lang)}
        </span>
      )}
    </Link>
  );

  return (
    <>
      <div className="floating-top">
        <TicketBar label={t(text.top)} stub={book} className="max-md:hidden">
          {/* Kiri dan kanan sama lebar, supaya menu tepat di tengah. */}
          <div className="flex flex-1 basis-0">
            <Link href="/" aria-label="Beranda" className="ml-4 flex-none rounded-lg">
              <Logo priority className="h-8 lg:h-9" />
            </Link>
          </div>
          <div className="flex h-full flex-none">{links("top")}</div>
          <div className="flex flex-1 basis-0 justify-end">
            <LanguageSwitch className="mr-5 bg-mist" />
          </div>
        </TicketBar>
        <TicketBar label={t(text.top)} className="md:hidden">
          <Link href="/" aria-label="Beranda" className="ml-3 flex-none rounded-lg">
            <Logo priority className="h-8" />
          </Link>
          <LanguageSwitch className="mr-2 ml-auto bg-mist" />
        </TicketBar>
      </div>
      <div className="fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom,0px))] z-30 [--bar:58px] [--stub:92px] md:hidden">
        <TicketBar label={t(text.bottom)} stub={book}>
          {links("bottom")}
        </TicketBar>
      </div>
    </>
  );
}
