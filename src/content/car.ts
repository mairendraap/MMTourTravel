import { loc } from "@/lib/localized";
import type { Localized } from "@/types";

export type CarHire = "day" | "transfer";

/** Tujuan yang bisa dipilih di bagian mobil + driver. */
export const carDestinations = [
  { id: "djawatan", name: loc("Djawatan", "Djawatan") },
  { id: "ijen", name: loc("Kawah Ijen", "Ijen Crater") },
  { id: "baluran", name: loc("Baluran", "Baluran") },
  { id: "pulau-merah", name: loc("Pulau Merah", "Red Island") },
  { id: "bangsring", name: loc("Bangsring", "Bangsring") },
  { id: "airport", name: loc("Bandara", "Airport") },
] as const satisfies readonly { id: string; name: Localized }[];

export type CarDestinationId = (typeof carDestinations)[number]["id"];

export const CAR_LIMITS = { stops: 4, people: { min: 1, max: 14 } };
