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

export type CarVehicle = "pajero" | "jeep";

/** Tujuan yang memakai jeep. Rute lain memakai Pajero Sport. */
export const JEEP_STOP: CarDestinationId = "djawatan";

/** Aturannya satu: kalau Djawatan ada di rute, kendaraannya jeep. */
export const carVehicle = (stops: readonly CarDestinationId[]): CarVehicle =>
  stops.includes(JEEP_STOP) ? "jeep" : "pajero";

export const carVehicleNames: Record<CarVehicle, Localized> = {
  pajero: loc("Pajero Sport", "Pajero Sport"),
  jeep: loc("Jeep", "Jeep"),
};

export const CAR_LIMITS = { stops: 4, people: { min: 1, max: 14 } };
