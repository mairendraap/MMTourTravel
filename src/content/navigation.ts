import { loc } from "@/lib/localized";
import type { Localized } from "@/types";

/** `shortLabel` dipakai di menu bawah ponsel. Tanpa itu, menunya tidak tampil di ponsel. */
export const navigation: { href: string; label: Localized; shortLabel?: Localized }[] = [
  { href: "#paket", label: loc("Paket", "Tours"), shortLabel: loc("Paket", "Tours") },
  { href: "#sewa", label: loc("Sewa alat", "Gear rental"), shortLabel: loc("Sewa alat", "Gear") },
  { href: "#mobil", label: loc("Mobil + driver", "Car + driver"), shortLabel: loc("Mobil", "Car") },
  { href: "#tanya", label: loc("Tanya jawab", "Questions") },
];
