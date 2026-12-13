import { getPackage } from "@/content/packages";
import type { BookingMode, PackageId, TourPackage } from "@/types";

const gearColors: TourPackage["colors"] = {
  background: "var(--color-leaf)",
  text: "var(--color-ink)",
  heading: "var(--color-forest)",
  posterWord: "var(--color-forest)",
};

/** Warna halaman mengikuti tujuan yang dipilih. */
export const getBookingColors = (mode: BookingMode, packageId: PackageId) =>
  mode === "gear" ? gearColors : getPackage(packageId).colors;
