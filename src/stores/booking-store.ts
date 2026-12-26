import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { getGear, isGearId } from "@/lib/gear";
import { getContent, isPackageId } from "@/lib/content/site-content";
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
  PlacedOrder,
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
  /** Pesanan yang sudah dibuat di server, null sebelum pembeli lanjut ke pembayaran */
  order: PlacedOrder | null;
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
  setOrder: (order: PlacedOrder | null) => void;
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

/** Alat yang masih ada di katalog, jumlahnya tidak diubah. */
const knownGear = (cart: Cart) =>
  Object.fromEntries(Object.entries(cart).filter(([id, quantity]) => isGearId(id) && Number.isFinite(quantity)));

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
      order: null,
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
      setOrder: (order) => set({ order }),
      startNew: () =>
        set((state) => ({
          cart: {},
          status: "draft",
          order: null,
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
      partialize: ({ mode, packageId, cart, days, people, date, contact, status, order }) => ({
        mode, packageId, cart, days, people, date, contact, status, order,
      }),
      merge: (saved, current) => {
        const data = (saved ?? {}) as Partial<BookingDraft> & {
          status?: BookingStatus;
          order?: PlacedOrder | null;
        };
        const contact = { ...emptyContact, ...data.contact };
        const draft = { ...current, ...data, contact, cart: data.cart ?? {} };
        // Alat di pesanan yang sudah dibuat berstatus Book, jadi stoknya terbaca 0.
        // Keranjang pesanan itu jangan dipotong mengikuti stok, cukup buang alat yang sudah tidak ada.
        const placed = !!data.order && data.order.key === orderKey(draft);
        const { gear, bundles } = getContent();
        return {
          ...draft,
          // Katalog yang sedang kosong tidak punya alat untuk dipesan.
          mode: !placed && gear.length + bundles.length === 0 ? "tour" : draft.mode,
          // Paket yang sudah tidak dijual diganti paket pertama.
          packageId: [data.packageId, current.packageId].find((id) => isPackageId(id)) ?? getContent().packages[0].id,
          cart: placed ? knownGear(draft.cart) : cleanCart(data.cart),
        };
      },
    },
  ),
);

/** Sidik isi pesanan: apa, kapan, berapa banyak, dan siapa. Berubah sedikit saja berarti pesanan baru. */
export const orderKey = ({ mode, packageId, cart, date, days, people, contact }: BookingDraft) =>
  JSON.stringify([
    mode,
    mode === "tour" ? [packageId, people] : days,
    Object.entries(cart).sort(),
    date,
    contact.name.trim(),
    contact.phone.trim(),
  ]);

/** Pesanan di server (sewa alat RNT-..., paket wisata TRP-...) yang masih cocok dengan isi pesanan sekarang. */
export const selectPlacedOrder = (state: BookingState) =>
  state.order && state.order.key === orderKey(state) ? state.order : null;

/** Kode booking dari server. Kosong sebelum pesanan dibuat. */
export const selectBookingCode = (state: BookingState) => selectPlacedOrder(state)?.id ?? "";
