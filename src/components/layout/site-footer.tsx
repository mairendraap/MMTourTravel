"use client";

import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { EditButton } from "@/features/admin/edit-button";
import { useContent } from "@/hooks/use-content";
import { useLang } from "@/hooks/use-lang";
import { loc } from "@/lib/localized";
import { whatsappLink } from "@/lib/whatsapp";

const text = {
  closing: loc("Sampai ketemu di ujung timur Jawa.", "See you at the eastern edge of Java."),
  waTrip: loc("Agen Trip", "Trip Agent"),
  waGear: loc("Sewa Alat", "Gear Rental"),
  address: loc("Alamat", "Address"),
  booked: loc("Sudah pesan?", "Already booked?"),
  check: loc("Cek status dan bayar", "Check status and pay"),
};

/** Motif batik gajah oling khas Banyuwangi */
function OlingPattern() {
  return (
    <svg aria-hidden="true" width="100%" height="132" className="block">
      <defs>
        <pattern id="oling" width="176" height="132" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="var(--color-ijen)" strokeLinecap="round">
            <path strokeWidth="9" d="M34 118C8 88 22 30 66 26c36-3 46 42 16 48-20 4-28-20-11-25" />
            <path strokeWidth="5" d="M34 118c22 6 44-4 54-20M88 98c14-2 24-12 26-24M128 112c-6-24 4-46 24-52M152 60c12-4 16-18 8-26" />
          </g>
          <g fill="var(--color-sand)">
            <circle cx="71" cy="49" r="4" />
            <circle cx="128" cy="30" r="5" />
            <circle cx="118" cy="22" r="4" />
            <circle cx="138" cy="22" r="4" />
            <circle cx="122" cy="40" r="4" />
            <circle cx="134" cy="40" r="4" />
          </g>
          <path
            fill="var(--color-ijen)"
            d="M24 62C8 60 2 48 4 38c12 2 20 12 20 24zM46 30C40 16 46 6 56 2c4 12 0 22-10 28zM132 86c-14-2-20-12-20-22 12 0 20 10 20 22zM140 76c2-14 12-20 24-20-2 12-12 20-24 20z"
          />
        </pattern>
      </defs>
      <rect width="100%" height="132" fill="url(#oling)" />
    </svg>
  );
}

export function SiteFooter() {
  const { t } = useLang();
  const { contact } = useContent();
  const contactLink = "link inline-block py-2";

  return (
    <footer className="bg-ocean text-white">
      <OlingPattern />
      <div className="px-gutter pt-14 pb-32 md:pb-16">
        <Logo variant="white" className="mb-10 h-28 md:h-36" />
        <p className="mb-12 max-w-[12em] font-display text-[clamp(40px,6.4vw,100px)] leading-none font-extrabold tracking-[-.045em]">
          {t(text.closing)}
        </p>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-8">
          <div>
            <strong className="block font-semibold">WhatsApp</strong>
            <div className="flex flex-col items-start">
              <a href={whatsappLink(undefined, "trip")} target="_blank" rel="noopener" className={contactLink}>
                {t(text.waTrip)}: {contact.whatsappTrip.label}
              </a>
              <a href={whatsappLink(undefined, "gear")} target="_blank" rel="noopener" className={contactLink}>
                {t(text.waGear)}: {contact.whatsapp.label}
              </a>
            </div>
          </div>
          <div>
            <strong className="block font-semibold">Email</strong>
            <a href={`mailto:${contact.email}`} className={`${contactLink} wrap-anywhere`}>
              {contact.email}
            </a>
          </div>
          <div>
            <strong className="block font-semibold">{t(text.booked)}</strong>
            <Link href="/cek-pesanan" transitionTypes={["nav-forward"]} className={contactLink}>
              {t(text.check)}
            </Link>
          </div>
          <div>
            <strong className="block font-semibold">{t(text.address)}</strong>
            {contact.mapsUrl ? (
              <a href={contact.mapsUrl} target="_blank" rel="noopener noreferrer" className={contactLink}>
                {contact.address}
              </a>
            ) : (
              <span className="inline-block py-2">{contact.address}</span>
            )}
          </div>
        </div>
        <EditButton target={{ section: "contact", id: "utama" }} className="mt-8">
          Edit kontak
        </EditButton>{" "}
        <EditButton target={{ section: "bank", id: "utama" }} className="mt-8">
          Edit rekening transfer
        </EditButton>
      </div>
    </footer>
  );
}
