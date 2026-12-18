import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { getGear, isGearId } from "@/content/gear";
import { isPackageId } from "@/content/packages";
import { LIMITS } from "@/lib/booking";
import { isBookableDate, isoDaysFromToday } from "@/lib/date";
import type {
  BookingDraft,
  BookingMode,
  BookingStatus,
  Cart,
  Contact,
  GearId,
  PackageId,
} from "@/types";

/** Bagian kalimat pemesanan yang panelnya sedang terbuka. */
export type SentenceSlot = "what" | "when" | "amount" | null;

const emptyContact: Contact = {
  name: "",
  phone: "",
  email: "",
  pickup: "",
  notes: "",
};

interface BookingState extends BookingDraft {
  status: BookingStatus;
  openSlot: SentenceSlot;
  /** true setelah data tersimpan selesai dimuat di browser */
  ready: boolean;
  setMode: (mode: BookingMode) => void;
  setPackage: (packageId: PackageId) => void;
  setDate: (date: string) => void;
  changePeople: (by: number) => void;
  changeDays: (by: number) => void;
  changeGear: (id: GearId, by: number) => void;
  setContact: (field: keyof Contact, value: string) => void;
  setOpenSlot: (slot: SentenceSlot) => void;
  setStatus: (status: BookingStatus) => void;
  startNew: () => void;
  markReady: () => void;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const withQuantity = (cart: Cart, id: GearId, quantity: number): Cart => {
  const next = { ...cart };
  const allowed = clamp(Math.round(quantity), 0, getGear(id).stock);
  if (allowed > 0) next[id] = allowed;
  else delete next[id];
  return next;
};

/** Buang data lama yang sudah tidak berlaku, misalnya alat yang dihapus. */
const cleanCart = (cart: Cart | undefined) =>
  Object.entries(cart ?? {}).reduce<Cart>(
    (result, [id, quantity]) =>
      isGearId(id) && Number.isFinite(quantity)
        ? withQuantity(result, id, quantity)
        : result,
    {},
  );

export const useBookingStore = create<BookingState>()(
  persist(
    (set) => ({
      mode: "tour",
      packageId: "ijen",
      cart: {},
      days: 2,
      people: 2,
      date: "",
      contact: emptyContact,
      status: "draft",
      openSlot: "what",
      ready: false,

      setMode: (mode) => set({ mode, openSlot: "what" }),
      setPackage: (packageId) => set({ packageId }),
      setDate: (date) => set({ date }),
      changePeople: (by) =>
        set((state) => ({
          people: clamp(state.people + by, LIMITS.people.min, LIMITS.people.max),
        })),
      changeDays: (by) =>
        set((state) => ({
          days: clamp(state.days + by, LIMITS.days.min, LIMITS.days.max),
        })),
      changeGear: (id, by) =>
        set((state) => ({
          cart: withQuantity(state.cart, id, (state.cart[id] ?? 0) + by),
        })),
      setContact: (field, value) =>
        set((state) => ({ contact: { ...state.contact, [field]: value } })),
      setOpenSlot: (openSlot) => set({ openSlot }),
      setStatus: (status) => set({ status }),
      startNew: () =>
        set((state) => ({
          cart: {},
          status: "draft",
          openSlot: "what",
          contact: { ...state.contact, notes: "" },
        })),
      markReady: () =>
        set((state) => ({
          ready: true,
          date: isBookableDate(state.date) ? state.date : isoDaysFromToday(7),
        })),
    }),
    {
      name: "mmt-booking",
      // sessionStorage: aman saat halaman dimuat ulang, data diri hilang saat tab ditutup.
      storage: createJSONStorage(() => sessionStorage),
      skipHydration: true,
      partialize: ({ mode, packageId, cart, days, people, date, contact, status }) => ({
        mode, packageId, cart, days, people, date, contact, status,
      }),
      merge: (saved, current) => {
        const data = (saved ?? {}) as Partial<BookingDraft> & {
          status?: BookingStatus;
        };
        return {
          ...current,
          ...data,
          packageId: isPackageId(data.packageId) ? data.packageId : current.packageId,
          cart: cleanCart(data.cart),
          contact: { ...emptyContact, ...data.contact },
        };
      },
    },
  ),
);
