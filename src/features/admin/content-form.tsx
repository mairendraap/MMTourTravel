"use client";

import { useState } from "react";
import { useContent } from "@/hooks/use-content";
import { contentSpecs, type ContentSection, type ContentValues } from "@/lib/content/fields";
import { contentValues } from "@/lib/content/site-content";
import { EditorFrame } from "./editor-frame";
import { FieldInput } from "./fields";
import { adminRequest } from "./request";

const titles: Record<ContentSection, string> = {
  package: "Edit paket wisata",
  bundle: "Edit paket alat",
  destination: "Edit tempat ikonik",
  faq: "Edit pertanyaan",
  contact: "Edit kontak",
};

const save = (body: object) => adminRequest("/api/admin/content", "PUT", body);

/** Formulir paket, tempat ikonik, tanya jawab, dan kontak. Isiannya mengikuti contentSpecs. */
export function ContentForm({ section, id }: { section: ContentSection; id?: string }) {
  const content = useContent();
  const isFaq = section === "faq";
  const index = isFaq ? Number(id ?? content.faq.length) : 0;
  const [initial] = useState(() => contentValues(content, section, isFaq ? String(index) : (id ?? "")));
  const [values, setValues] = useState<ContentValues>(initial);

  /** Tanya jawab disimpan sebagai satu daftar utuh. */
  const faqItems = (change: (items: ContentValues[]) => ContentValues[]) => ({
    section,
    items: change(content.faq.map((entry) => ({ ...entry }))),
  });

  return (
    <EditorFrame
      title={isFaq && id === undefined ? "Tambah pertanyaan" : titles[section]}
      dirty={JSON.stringify(values) !== JSON.stringify(initial)}
      onSave={() => save(isFaq ? faqItems((items) => items.toSpliced(index, 1, values)) : { section, id, values })}
      onDelete={isFaq && id !== undefined && content.faq.length > 1 ? () => save(faqItems((items) => items.toSpliced(index, 1))) : undefined}
    >
      {contentSpecs[section].fields.map((field) => (
        <FieldInput
          key={field.key}
          field={field}
          value={values[field.key]}
          onChange={(value) => setValues((current) => ({ ...current, [field.key]: value }))}
        />
      ))}
    </EditorFrame>
  );
}
