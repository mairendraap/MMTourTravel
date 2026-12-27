"use client";

import Link from "next/link";
import { TicketBar } from "@/components/layout/ticket-bar";
import { LanguageSwitch } from "@/components/ui/language-switch";
import { Logo } from "@/components/ui/logo";
import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { whatsappLink } from "@/lib/whatsapp";
import { useBookingStore } from "@/stores/booking-store";

const text = {
  nav: loc("Utama", "Main"),
  home: loc("Kembali ke beranda", "Back to home"),
  homeShort: loc("Beranda", "Home"),
  edit: loc("Ubah pesanan", "Change booking"),
  ask: loc("Tanya lewat WhatsApp", "Ask on WhatsApp"),
  askMessage: loc(
    "Halo MM Tour Banyuwangi, saya mau tanya soal pemesanan.",
    "Hello MM Tour Banyuwangi, I have a question about booking.",
  ),
};

/** Navbar melayang halaman pemesanan. Memakai batang tiket yang sama dengan landing page. */
export function BookingNav({ back = "home" }: { back?: "home" | "edit" }) {
  const { t } = useLang();
  const mode = useBookingStore((state) => state.mode);
  const item = "group inline-flex h-full items-center gap-1.5 px-2 font-semibold xs:gap-2 xs:px-3 whitespace-nowrap md:px-4";

  return (
    <>
      <div className="floating-top">
        <TicketBar label={t(text.nav)}>
          <Logo variant="mark" priority className="ml-3 h-8 sm:hidden" />
          <Logo priority className="mx-4 h-8 max-sm:hidden lg:h-9" />
          <Link href={back === "edit" ? "/pesan" : "/"} transitionTypes={["nav-back"]} className={item}>
            <span aria-hidden="true" className="transition-transform duration-300 group-hover:-translate-x-1">
              ←
            </span>
            {back === "edit" ? (
              t(text.edit)
            ) : (
              <>
                <span className="max-md:hidden">{t(text.home)}</span>
                <span className="md:hidden">{t(text.homeShort)}</span>
              </>
            )}
          </Link>
          <a
            href={whatsappLink(t(text.askMessage), mode === "tour" ? "trip" : "gear")}
            target="_blank"
            rel="noopener"
            className={`${item} ml-auto max-md:hidden`}
          >
            {t(text.ask)}
          </a>
          <LanguageSwitch className="mr-2 bg-mist max-md:ml-auto md:mr-4" />
        </TicketBar>
      </div>
      {/* Ruang kosong setinggi navbar */}
      <div aria-hidden="true" className="h-21 md:h-26" />
    </>
  );
}
