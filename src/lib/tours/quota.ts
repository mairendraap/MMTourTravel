/**
 * Kuota peserta paket wisata. File ini dipakai di server dan di browser, jadi tanpa impor server.
 *
 * Admin mengisi tab Kuota: Paket (ID paket atau "semua"), Periode (YYYY-MM untuk sebulan
 * atau YYYY-MM-DD untuk satu tanggal), dan Maks_Pax.
 */
export interface QuotaLimit {
  /** ID paket, atau "semua" untuk batas gabungan semua paket */
  packageId: string;
  /** YYYY-MM atau YYYY-MM-DD */
  period: string;
  maxPax: number;
  /** Jumlah peserta yang sudah terpakai di periode ini (pesanan yang belum ditolak atau dibatalkan) */
  used: number;
}

export const ALL_PACKAGES = 'semua';

/** Batas yang berlaku untuk satu tanggal dan paket: periode bulanan atau harian yang cocok. */
export const limitsFor = (limits: QuotaLimit[], packageId: string, date: string) =>
  limits.filter(
    (limit) =>
      (limit.packageId === packageId || limit.packageId === ALL_PACKAGES) &&
      (limit.period === date || limit.period === date.slice(0, 7)),
  );

/** Sisa tempat di satu tanggal. null berarti tidak ada batas yang diatur. */
export const remainingSeats = (limits: QuotaLimit[], packageId: string, date: string) => {
  const matching = limitsFor(limits, packageId, date);
  if (matching.length === 0) return null;
  return Math.max(0, Math.min(...matching.map((limit) => limit.maxPax - limit.used)));
};
