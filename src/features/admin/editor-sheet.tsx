"use client";

import type { EditTarget } from "@/stores/admin-store";
import { ContentForm } from "./content-form";
import { GearForm } from "./gear-form";

/** Panel edit. Isinya formulir alat atau formulir isi landing, sesuai yang dipilih admin. */
export function EditorSheet({ target }: { target: EditTarget }) {
  return target.section === "gear" ? <GearForm id={target.id} /> : <ContentForm section={target.section} id={target.id} />;
}
