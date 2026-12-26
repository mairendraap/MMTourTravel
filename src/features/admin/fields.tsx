"use client";

import { Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useId, useState, type ChangeEvent } from "react";
import { cn } from "@/lib/cn";
import { isBilingual, type ContentField } from "@/lib/content/fields";
import { VISIBILITY } from "@/lib/content/site-content";
import type { Localized } from "@/types";
import { adminRequest } from "./request";
import { resizeImage } from "./resize-image";

export const inputClass =
  "w-full min-w-0 rounded-lg border border-field bg-white px-3.5 text-base text-ink placeholder:text-slate";

export const Hint = ({ children }: { children: string }) => <p className="mt-1.5 text-sm/[1.45] text-slate">{children}</p>;

/** Angka saja yang disimpan, titik ribuan hanya untuk tampilan. */
export function NumberInput({ id, value, onChange, prefix }: { id: string; value: string; onChange: (value: string) => void; prefix?: string }) {
  return (
    <span className="relative block">
      {prefix && (
        <span aria-hidden="true" className="absolute inset-y-0 left-3.5 grid place-items-center text-slate">
          {prefix}
        </span>
      )}
      <input
        id={id}
        inputMode="numeric"
        value={value && Number(value).toLocaleString("id-ID")}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 9))}
        className={cn(inputClass, "h-12", prefix && "pl-11")}
      />
    </span>
  );
}

const LANGS = [
  { lang: "id", tag: "ID", name: "Indonesia" },
  { lang: "en", tag: "EN", name: "Inggris" },
] as const;

/** Teks Indonesia dan Inggris, satu di bawah yang lain. */
function BilingualInput({ id, field, value, onChange }: { id: string; field: ContentField; value: Localized; onChange: (value: Localized) => void }) {
  const long = field.kind === "longtext";
  const Control = long ? "textarea" : "input";
  return (
    <div className="grid gap-2">
      {LANGS.map(({ lang, tag, name }) => (
        <div key={lang} className="flex gap-2.5">
          <span aria-hidden="true" className="w-6 pt-3 font-display text-sm font-extrabold text-ocean">
            {tag}
          </span>
          <Control
            id={lang === "id" ? id : undefined}
            aria-label={`${field.label}, bahasa ${name}`}
            lang={lang}
            maxLength={field.max}
            value={value[lang]}
            placeholder={lang === "en" ? "Kosongkan kalau sama" : undefined}
            onChange={(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange({ ...value, [lang]: event.target.value })}
            className={cn(inputClass, long ? "field-sizing-content min-h-24 resize-none py-2.5 leading-normal" : "h-12")}
          />
        </div>
      ))}
    </div>
  );
}

interface Stop {
  time: string;
  id: string;
  en: string;
}

const toStops = (value: Localized): Stop[] => {
  const split = (line = "") => /^(\S*) ?(.*)$/.exec(line) ?? ["", "", ""];
  const english = value.en.split("\n");
  return value.id.split("\n").map((line, index) => {
    const [, time, activity] = split(line);
    return { time, id: activity, en: split(english[index])[2] };
  });
};

const fromStops = (stops: Stop[]): Localized => ({
  id: stops.map((stop) => `${stop.time} ${stop.id}`).join("\n"),
  // Baris Inggris yang kosong memakai teks Indonesia, supaya urutannya tetap sama.
  en: stops.map((stop) => `${stop.time} ${stop.en}`).join("\n"),
});

/** "0515" menjadi "05.15" */
const formatTime = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}.${digits.slice(2)}` : digits;
};

/** Jadwal jam per jam. Urutannya mengikuti urutan di sini, karena paket bisa lewat tengah malam. */
function ScheduleInput({ value, onChange }: { value: Localized; onChange: (value: Localized) => void }) {
  const stops = toStops(value);
  const change = (index: number, patch: Partial<Stop>) =>
    onChange(fromStops(stops.map((stop, position) => (position === index ? { ...stop, ...patch } : stop))));

  return (
    <div>
      <ol className="grid gap-4">
        {stops.map((stop, index) => (
          <li key={index} className="grid grid-cols-[76px_minmax(0,1fr)_44px] gap-2">
            <input
              aria-label={`Jam kegiatan ${index + 1}`}
              inputMode="numeric"
              placeholder="05.15"
              value={stop.time}
              onChange={(event) => change(index, { time: formatTime(event.target.value) })}
              className={cn(inputClass, "h-12 px-2 text-center font-display font-extrabold")}
            />
            <input
              aria-label={`Kegiatan ${index + 1}, bahasa Indonesia`}
              placeholder="Kegiatan"
              maxLength={90}
              value={stop.id}
              onChange={(event) => change(index, { id: event.target.value })}
              className={cn(inputClass, "h-12")}
            />
            <button
              type="button"
              aria-label={`Hapus kegiatan ${index + 1}`}
              disabled={stops.length === 1}
              onClick={() => onChange(fromStops(stops.filter((_, position) => position !== index)))}
              className="grid size-11 place-items-center self-center rounded-full text-danger hover:bg-danger/10 disabled:opacity-30"
            >
              <Trash2 aria-hidden="true" className="size-4.5" />
            </button>
            <input
              aria-label={`Kegiatan ${index + 1}, bahasa Inggris`}
              lang="en"
              placeholder="Bahasa Inggris, kosongkan kalau sama"
              maxLength={90}
              value={stop.en}
              onChange={(event) => change(index, { en: event.target.value })}
              className={cn(inputClass, "col-start-2 h-12")}
            />
          </li>
        ))}
      </ol>
      {stops.length < 20 && (
        <button
          type="button"
          onClick={() => onChange(fromStops([...stops, { time: "", id: "", en: "" }]))}
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[15px] font-bold text-ocean inset-ring-2 inset-ring-ocean"
        >
          <Plus aria-hidden="true" className="size-4" strokeWidth={2.6} />
          Tambah kegiatan
        </button>
      )}
    </div>
  );
}

/** Foto dikecilkan di browser sebelum dikirim. Data lokasi dari kamera ikut terbuang. */
export function PhotoInput({ id, value, onChange, emptyLabel }: { id: string; value: string; onChange: (value: string) => void; emptyLabel: string }) {
  const [state, setState] = useState<{ loading: boolean; error: string }>({ loading: false, error: "" });

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setState({ loading: true, error: "" });
    try {
      const { url } = await adminRequest<{ url: string }>("/api/admin/media", "POST", await resizeImage(file));
      onChange(url);
      setState({ loading: false, error: "" });
    } catch (cause) {
      setState({ loading: false, error: cause instanceof Error ? cause.message : "Foto belum terunggah." });
    }
  };

  return (
    <div>
      <div className="flex items-center gap-4">
        <div className="relative grid h-28 w-40 flex-none place-items-center overflow-hidden rounded-xl bg-mist px-3 text-center text-sm/[1.35] text-slate">
          {value ? <Image src={value} alt="Foto yang dipakai" fill sizes="160px" className="object-cover" /> : emptyLabel}
        </div>
        <div className="grid gap-2">
          <label
            htmlFor={id}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-ocean px-4.5 text-[15px] font-bold text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ijen"
          >
            {state.loading ? "Mengunggah…" : value ? "Ganti foto" : "Unggah foto"}
            <input id={id} type="file" accept="image/jpeg,image/png,image/webp" disabled={state.loading} onChange={upload} className="sr-only" />
          </label>
          {value && (
            <button type="button" onClick={() => onChange("")} className="min-h-11 rounded-full px-4 text-[15px] font-bold text-danger hover:bg-danger/10">
              Hapus foto
            </button>
          )}
        </div>
      </div>
      {state.error && (
        <p role="alert" className="mt-2 font-medium text-danger">
          {state.error}
        </p>
      )}
    </div>
  );
}

/** Sakelar tampil atau disembunyikan. */
function VisibleInput({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  const on = value !== VISIBILITY.hidden;
  return (
    <span className="flex min-h-11 items-center gap-3">
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={on}
        onChange={(event) => onChange(event.target.checked ? VISIBILITY.shown : VISIBILITY.hidden)}
        className="relative h-8 w-14 flex-none cursor-pointer appearance-none rounded-full bg-field transition-colors duration-200 before:absolute before:top-1 before:left-1 before:size-6 before:rounded-full before:bg-white before:transition-[translate] before:duration-200 checked:bg-ocean checked:before:translate-x-6"
      />
      <span>{on ? "Tampil" : "Disembunyikan"}</span>
    </span>
  );
}

/** Satu isian di formulir edit, bentuknya mengikuti jenis datanya. */
export function FieldInput({ field, value, onChange }: { field: ContentField; value: Localized; onChange: (value: Localized) => void }) {
  const id = useId();
  const setPlain = (text: string) => onChange({ id: text, en: "" });

  const input = (() => {
    switch (field.kind) {
      case "schedule":
        return <ScheduleInput value={value} onChange={onChange} />;
      case "photo":
        return <PhotoInput id={id} value={value.id} onChange={setPlain} emptyLabel="Belum diganti" />;
      case "visible":
        return <VisibleInput id={id} value={value.id} onChange={setPlain} />;
      case "number":
      case "rupiah":
        return <NumberInput id={id} value={value.id} onChange={setPlain} prefix={field.kind === "rupiah" ? "Rp" : undefined} />;
      default:
        if (isBilingual(field.kind)) return <BilingualInput id={id} field={field} value={value} onChange={onChange} />;
        return (
          <input
            id={id}
            type={field.kind === "phone" ? "tel" : field.kind === "email" ? "email" : field.kind === "url" ? "url" : "text"}
            maxLength={field.max}
            value={value.id}
            onChange={(event) => setPlain(event.target.value)}
            className={cn(inputClass, "h-12")}
          />
        );
    }
  })();

  return (
    <div>
      {field.kind === "schedule" ? (
        <p className="mb-1.5 font-semibold">{field.label}</p>
      ) : (
        <label htmlFor={id} className="mb-1.5 block w-fit font-semibold">
          {field.label}
        </label>
      )}
      {input}
      {field.hint && <Hint>{field.hint}</Hint>}
    </div>
  );
}
