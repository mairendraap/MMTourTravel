import { use } from "react";
import { ContentContext } from "@/components/providers/content-provider";

/** Isi landing dari backend: alat, paket alat, paket wisata, tempat ikonik, tanya jawab, dan kontak. */
export const useContent = () => {
  const content = use(ContentContext);
  if (!content) throw new Error("useContent harus dipakai di dalam ContentProvider.");
  return content;
};
