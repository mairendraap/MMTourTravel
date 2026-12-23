import { randomInt } from 'crypto';

/** Tanpa huruf dan angka yang mirip (0/O, 1/I), supaya mudah diketik ulang. */
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Kode acak seperti TRP-K7M2QX atau RNT-K7M2QX. Kode ini satu-satunya kunci untuk membuka tiket di /cek-pesanan,
 * jadi harus dari randomInt (bukan jam atau nomor urut) supaya tidak bisa ditebak.
 */
export const newBookingCode = (prefix: 'TRP' | 'RNT') =>
  `${prefix}-${Array.from({ length: 6 }, () => CHARS[randomInt(CHARS.length)]).join('')}`;
