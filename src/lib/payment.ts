import type { BookingDraft, PlacedOrder } from "@/types";

export type PaymentState = "paid" | "pending" | "failed";
export type PaymentMethodId = "qris" | "transfer";

/** Pesan galat dari server, sudah dalam bahasa Indonesia dan aman ditampilkan. */
export class PaymentError extends Error {}

const call = async <T>(input: string, init?: RequestInit): Promise<T> => {
  let response: Response;
  try {
    response = await fetch(input, { ...init, cache: "no-store" });
  } catch {
    throw new PaymentError("Koneksi terputus. Periksa internet lalu coba lagi.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) throw new PaymentError(data?.error ?? "Terjadi kesalahan. Coba lagi.");
  return data as T;
};

/** Membuat pesanan sewa alat di server. Harga dihitung ulang di server dari katalog. */
export const createGearOrder = async (draft: BookingDraft) => {
  const { orderId, total } = await call<{ orderId: string; total: number }>("/api/booking/gear", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      cart: draft.cart,
      date: draft.date,
      days: draft.days,
      contact: draft.contact,
    }),
  });
  return { id: orderId, total } satisfies Omit<PlacedOrder, "key">;
};

/** Mengirim pesanan paket wisata. Statusnya Menunggu konfirmasi sampai admin menerimanya. */
export const createTourBooking = (draft: BookingDraft) =>
  call<{ code: string; total: number }>("/api/tour/booking", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      packageId: draft.packageId,
      date: draft.date,
      people: draft.people,
      cart: draft.cart,
      contact: draft.contact,
    }),
  });

export interface PaymentInfo {
  method: PaymentMethodId;
  total: number;
  /** Sudah lunas sebelumnya */
  paid?: boolean;
  /** QRIS belum aktif karena kunci Midtrans belum diisi */
  unavailable?: boolean;
  qrCodeUrl?: string;
  /** ID transaksi Midtrans, dipakai untuk cek status */
  midtransOrderId?: string;
  bank?: { ready: boolean; bank: string; number: string; owner: string };
}

export const preparePayment = (orderId: string, method: PaymentMethodId) =>
  call<PaymentInfo>("/api/booking/pay", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId, method }),
  });

export const fetchPaymentState = async (orderId: string, ref?: string) => {
  const params = new URLSearchParams({ orderId });
  if (ref) params.set("ref", ref);
  const { status } = await call<{ status: PaymentState }>(`/api/booking/status?${params}`);
  return status;
};

/** Data pesanan yang tampil di halaman cek pesanan. Sama dengan PublicBooking di server. */
export interface LookedUpBooking {
  code: string;
  kind: "tour" | "gear";
  status: "waiting" | "unpaid" | "paid" | "rejected" | "cancelled" | "done";
  packageName: string;
  packageId: string;
  date: string;
  endDate: string;
  pax: number;
  days: number;
  name: string;
  gear: string;
  total: number;
  remark: string;
  canPay: boolean;
}

/** Cek pesanan dengan kode booking. `ref` untuk cek status QRIS. */
export const lookupBooking = async (code: string, ref?: string) => {
  const { booking } = await call<{ booking: LookedUpBooking }>("/api/cek-pesanan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, ref }),
  });
  return booking;
};

export const prepareLookupPayment = (code: string, method: PaymentMethodId) =>
  call<PaymentInfo>("/api/cek-pesanan/bayar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, method }),
  });
