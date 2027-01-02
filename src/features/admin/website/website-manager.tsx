"use client";

import { ArrowLeft, ArrowRight, Pencil, Plus } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { gearArt } from "@/content/gear";
import { useContent } from "@/hooks/use-content";
import { LISTS } from "@/lib/content/fields";
import { formatRupiah } from "@/lib/format";
import { openEditor, type EditTarget } from "@/stores/admin-store";
import { HiddenBadge } from "../hidden-badge";

const barLink =
  "inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-[15px] font-semibold whitespace-nowrap transition-colors duration-200 hover:bg-white/15";

/** Semua isi landing dalam satu halaman dashboard. Tiap baris membuka panel edit yang sama dengan mode admin di landing. */
export function WebsiteManager() {
  const { all, gear, faq, contact, review, bank, summary } = useContent();

  return (
    <>
      <header className="px-gutter flex min-h-16 flex-wrap items-center gap-x-1 bg-ink text-white max-md:px-2">
        <a href="/admin" className={barLink}>
          <ArrowLeft aria-hidden="true" className="size-4.5" />
          Dashboard
        </a>
        <Link href="/" className={`${barLink} ml-auto`}>
          Buka landing
          <ArrowRight aria-hidden="true" className="size-4.5" />
        </Link>
      </header>

      <main className="px-gutter mx-auto max-w-300 pt-[clamp(32px,5vw,64px)] pb-24">
        <h1 className="text-[clamp(40px,6vw,76px)]/[1] font-extrabold tracking-[-.05em] text-ocean">Isi website</h1>
        <p className="mt-4 max-w-[36em] text-slate">Yang diubah di sini langsung tampil di landing dan tersimpan di spreadsheet.</p>

        <Section title="Paket wisata" add="Tambah paket" target={{ section: "package" }} full={all.package.length >= LISTS.package.max}>
          {all.package.map((tour) => (
            <Row
              key={tour.id}
              target={{ section: "package", id: tour.id }}
              photo={tour.images.photo}
              name={tour.name.id}
              detail={`${formatRupiah(tour.pricePerPerson)} per orang, ${tour.duration.id.toLowerCase()}`}
              hidden={tour.hidden}
            />
          ))}
        </Section>

        <Section title="Alat sewa" add="Tambah alat" target={{ section: "gear" }} empty="Belum ada alat. Selama kosong, pilihan sewa alat tidak tampil di halaman pemesanan.">
          {gear.map((item) => (
            <Row
              key={item.id}
              target={{ section: "gear", id: item.id }}
              photo={item.photo ?? (item.kind && gearArt[item.kind].image)}
              contain={!item.photo}
              name={item.name.id}
              detail={`${formatRupiah(item.pricePerDay)} per hari, ${item.stock > 0 ? `${item.stock} tersedia` : "tidak tersedia"}`}
            />
          ))}
        </Section>

        <Section title="Paket alat" add="Tambah paket alat" target={{ section: "bundle" }} full={all.bundle.length >= LISTS.bundle.max} empty="Belum ada paket alat.">
          {all.bundle.map((bundle) => (
            <Row
              key={bundle.id}
              target={{ section: "bundle", id: bundle.id }}
              photo={bundle.cover}
              name={bundle.name.id}
              detail={`${formatRupiah(bundle.pricePerDay)} per hari, stok ${bundle.stock}`}
              hidden={bundle.hidden}
            />
          ))}
        </Section>

        <Section title="Tempat ikonik" add="Tambah tempat" target={{ section: "destination" }} full={all.destination.length >= LISTS.destination.max}>
          {all.destination.map((place) => (
            <Row
              key={place.id}
              target={{ section: "destination", id: place.id }}
              photo={place.photo}
              name={place.name.id}
              detail={`${place.distanceKm} km dari Banyuwangi`}
              hidden={place.hidden}
            />
          ))}
        </Section>

        <Section title="Tanya jawab" add="Tambah pertanyaan" target={{ section: "faq" }} full={faq.length >= 30}>
          {faq.map((entry, index) => (
            <Row key={entry.question.id} target={{ section: "faq", id: String(index) }} name={entry.question.id} detail={entry.answer.id} />
          ))}
        </Section>

        <Section title="Info usaha">
          <Row
            target={{ section: "bank", id: "utama" }}
            name="Rekening transfer"
            detail={bank.number ? `${bank.bank} ${bank.number}, a.n. ${bank.owner}` : "Belum diisi. Pelanggan belum bisa membayar lewat transfer."}
          />
          <Row
            target={{ section: "contact", id: "utama" }}
            name="Kontak"
            detail={`Sewa alat: ${contact.whatsapp.label}, Agen trip: ${contact.whatsappTrip.label}, ${contact.email}`}
          />
          <Row target={{ section: "review", id: "utama" }} name="Ulasan Google" detail={review.widgetUrl || "Belum diisi"} />
          <Row target={{ section: "summary", id: "utama" }} name="Ringkasan perusahaan/tour" detail={summary.body.id} />
        </Section>
      </main>
    </>
  );
}

interface SectionProps {
  title: string;
  /** Tulisan tombol tambah. Tanpa ini tidak ada tombolnya. */
  add?: string;
  target?: EditTarget;
  /** Jumlahnya sudah maksimal */
  full?: boolean;
  empty?: string;
  children: ReactNode[];
}

function Section({ title, add, target, full, empty, children }: SectionProps) {
  const hasRows = children.flat().length > 0;
  return (
    <section className="mt-14">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <h2 className="text-[28px]/[1.1] font-extrabold tracking-[-.035em]">{title}</h2>
        {add &&
          target &&
          (full ? (
            <p className="text-slate">Sudah maksimal</p>
          ) : (
            <button
              type="button"
              onClick={() => openEditor(target)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-sunrise px-4.5 text-[15px]/none font-bold transition-colors duration-200 hover:bg-[#ffae45]"
            >
              <Plus aria-hidden="true" className="size-4" strokeWidth={2.6} />
              {add}
            </button>
          ))}
      </div>
      {hasRows ? <ul className="border-t-2 border-ocean">{children}</ul> : <p className="border-t-2 border-ocean pt-4 text-slate">{empty}</p>}
    </section>
  );
}

interface RowProps {
  target: EditTarget;
  name: string;
  detail: string;
  photo?: StaticImageData | string;
  /** Gambar alat tanpa latar ditampilkan utuh */
  contain?: boolean;
  hidden?: boolean;
}

function Row({ target, name, detail, photo, contain, hidden }: RowProps) {
  return (
    <li className="border-b border-line">
      <button
        type="button"
        onClick={() => openEditor(target)}
        className="group flex min-h-19 w-full items-center gap-4 py-3 text-left transition-colors duration-200 hover:bg-mist"
      >
        {photo && (
          <span className="relative h-16 w-22 flex-none overflow-hidden rounded-lg bg-mist">
            <Image src={photo} alt="" fill sizes="88px" className={contain ? "object-contain p-1" : "object-cover"} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block font-semibold wrap-anywhere">{name}</span>
          <span className="line-clamp-2 text-[15px]/[1.45] text-slate">{detail}</span>
          {hidden && <HiddenBadge className="mt-2" />}
        </span>
        <span className="inline-flex flex-none items-center gap-2 pr-2 font-semibold text-ocean">
          <Pencil aria-hidden="true" className="size-4" strokeWidth={2.4} />
          <span className="max-sm:sr-only">Edit</span>
        </span>
      </button>
    </li>
  );
}
