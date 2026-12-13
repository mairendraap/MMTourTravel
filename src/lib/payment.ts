export type PaymentResult = "paid" | "failed";

/**
 * TODO: sambungkan ke Doku / Midtrans.
 * Saat ini selalu berhasil supaya alurnya bisa dicoba.
 */
export const checkPaymentStatus = async (): Promise<PaymentResult> => "paid";
