import type { PackageId } from "@/types";

/** Bagian foto yang penting supaya tidak terpotong. */
export const photoPosition = (id: PackageId) => (id === "ijen" ? "object-[50%_72%]" : "object-center");
