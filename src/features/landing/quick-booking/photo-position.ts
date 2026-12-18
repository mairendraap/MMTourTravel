import type { PackageId } from "@/types";

/** Bagian foto yang penting supaya tidak terpotong. */
export const photoPosition: Record<PackageId, string> = {
  ijen: "object-[50%_72%]",
  baluran: "object-[84%_60%]",
  "pulau-merah": "object-center",
  "dua-hari": "object-center",
};
