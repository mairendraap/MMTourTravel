"use client";

import { useState } from "react";
import { useContent } from "@/hooks/use-content";
import { contentSpecs, isListSection, LISTS, type ContentSection, type ContentValues } from "@/lib/content/fields";
import { contentValues } from "@/lib/content/site-content";
import { useBookingStore } from "@/stores/booking-store";
import { EditorFrame } from "./editor-frame";
import { FieldInput } from "./fields";
import { adminRequest } from "./request";

const API = "/api/admin/content";

/** Formulir isi landing: paket, tempat ikonik, tanya jawab, kontak, ulasan, dan rekening. Isiannya mengikuti contentSpecs. */
export function ContentForm({ section, id }: { section: ContentSection; id?: string }) {
  const content = useContent();
  const isFaq = section === "faq";
  const index = isFaq ? Number(id ?? content.faq.length) : 0;
  const [initial] = useState(() => contentValues(content, section, isFaq ? String(index) : id));
  const [values, setValues] = useState<ContentValues>(initial);
  const label = contentSpecs[section].label.toLowerCase();

  /** Tanya jawab disimpan sebagai satu daftar utuh. */
  const saveFaq = (change: (items: ContentValues[]) => ContentValues[]) =>
    adminRequest(API, "PUT", { section, items: change(content.faq.map((entry) => ({ ...entry }))) });

  const save = () => (isFaq ? saveFaq((items) => items.toSpliced(index, 1, values)) : adminRequest(API, "PUT", { section, id, values }));

  const canDelete =
    id !== undefined && (isFaq ? content.faq.length > 1 : isListSection(section) && content.all[section].length > LISTS[section].min);
  const remove = async () => {
    if (isFaq) return saveFaq((items) => items.toSpliced(index, 1));
    await adminRequest(API, "DELETE", { section, id });
    if (section === "bundle" && id) useBookingStore.getState().changeGear(id, -Infinity);
  };

  return (
    <EditorFrame
      title={`${id === undefined ? "Tambah" : "Edit"} ${label}`}
      dirty={JSON.stringify(values) !== JSON.stringify(initial)}
      onSave={save}
      onDelete={canDelete ? remove : undefined}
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
