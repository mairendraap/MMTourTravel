import { jakartaStamp } from '@/lib/jakarta-time';
import { gearKindFor } from '@/content/gear';
import { readSiteContent } from '@/lib/content/sheet-content';
import type { TourPackage } from '@/types';
import { LIMITS } from '@/lib/booking';
import { newBookingCode } from '@/lib/booking-code';
import { cleanPhone, cleanText } from '@/lib/clean-text';
import { readCatalog } from '@/lib/catalog/sheet-catalog';
import { inTurn } from '@/lib/in-turn';
import { isLogged, logPayment, type Payment } from '@/lib/orders/cashflow';
import { getSpreadsheetId, sheetsApi } from '@/lib/google-sheets';
import { ALL_PACKAGES, remainingSeats, type QuotaLimit } from './quota';

/**
 * Pesanan paket wisata dari landing, disimpan di tab Bookings.
 * Alurnya: Menunggu konfirmasi → (admin) Belum bayar atau Ditolak → (bayar) Lunas.
 */
export const BOOKING_STATUS = {
  waiting: 'Menunggu konfirmasi',
  unpaid: 'Belum bayar',
  paid: 'Lunas',
  rejected: 'Ditolak',
  cancelled: 'Batal',
} as const;

export type BookingStatusKey = keyof typeof BOOKING_STATUS;

/** Pesanan dengan status ini ikut menghabiskan kuota. */
const HOLDS_SEAT: BookingStatusKey[] = ['waiting', 'unpaid', 'paid'];

export interface TourBooking {
  code: string;
  createdAt: string;
  packageId: string;
  packageName: string;
  date: string;
  pax: number;
  name: string;
  phone: string;
  email: string;
  pickup: string;
  notes: string;
  gear: string;
  total: number;
  status: BookingStatusKey;
  /** Alasan ditolak atau catatan admin */
  remark: string;
  paymentMethod: string;
  paidAt: string;
  /** Nomor baris di sheet, untuk mengubah status */
  row: number;
}

export interface TourBookingInput {
  packageId: string;
  date: string;
  people: number;
  cart?: Record<string, number>;
  contact: { name: string; phone: string; email?: string; pickup?: string; notes?: string };
}

/** Kesalahan yang aman ditampilkan ke pengunjung. */
export class BookingInputError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

const statusKey = (value: string): BookingStatusKey =>
  (Object.entries(BOOKING_STATUS).find(([, label]) => label.toLowerCase() === value.trim().toLowerCase())?.[0] as
    | BookingStatusKey
    | undefined) ?? 'waiting';

const todayInJakarta = () => jakartaStamp().date;
const timestamp = () => {
  const { date, time } = jakartaStamp();
  return `${date} ${time}`;
};

export const isTourCode = (code: string) => /^TRP-[A-Z0-9]{6}$/.test(code);

export async function readBookings(): Promise<TourBooking[]> {
  const res = await sheetsApi().spreadsheets.values.get({ spreadsheetId: getSpreadsheetId(), range: 'Bookings!A:Q' });
  return (res.data.values || [])
    .map((row, index) => ({ row, index }))
    .slice(1)
    .filter(({ row }) => row[0])
    .map(({ row, index }) => ({
      code: String(row[0]).trim(),
      createdAt: row[1] || '',
      packageId: row[2] || '',
      packageName: row[3] || '',
      date: row[4] || '',
      pax: Number(row[5]) || 0,
      name: row[6] || '',
      phone: String(row[7] || ''),
      email: row[8] || '',
      pickup: row[9] || '',
      notes: row[10] || '',
      gear: row[11] || '',
      total: Number(String(row[12] ?? '').replace(/[^\d]/g, '')) || 0,
      status: statusKey(row[13] || ''),
      remark: row[14] || '',
      paymentMethod: row[15] || '',
      paidAt: row[16] || '',
      row: index + 1,
    }));
}

export async function findBooking(code: string) {
  return (await readBookings()).find((booking) => booking.code === code) ?? null;
}

interface QuotaRow {
  packageId: string;
  period: string;
  maxPax: number;
  note: string;
  row: number;
}

export async function readQuotaRows(): Promise<QuotaRow[]> {
  const res = await sheetsApi().spreadsheets.values.get({ spreadsheetId: getSpreadsheetId(), range: 'Kuota!A:D' });
  return (res.data.values || [])
    .map((row, index) => ({ row, index }))
    .slice(1)
    .filter(({ row }) => row[1] && /^\d{4}-\d{2}(-\d{2})?$/.test(String(row[1]).trim()) && Number(row[2]) >= 0)
    .map(({ row, index }) => ({
      packageId: String(row[0] || ALL_PACKAGES).trim().toLowerCase() || ALL_PACKAGES,
      period: String(row[1]).trim(),
      maxPax: Number(row[2]) || 0,
      note: row[3] || '',
      row: index + 1,
    }));
}

/** Semua batas kuota yang belum lewat, lengkap dengan jumlah yang sudah terpakai. */
export function computeLimits(quotas: QuotaRow[], bookings: TourBooking[]): QuotaLimit[] {
  const thisMonth = todayInJakarta().slice(0, 7);
  const holding = bookings.filter((booking) => HOLDS_SEAT.includes(booking.status));
  return quotas
    .filter((quota) => quota.period.slice(0, 7) >= thisMonth)
    .map((quota) => ({
      packageId: quota.packageId,
      period: quota.period,
      maxPax: quota.maxPax,
      used: holding
        .filter((booking) => quota.packageId === ALL_PACKAGES || booking.packageId === quota.packageId)
        .filter((booking) => booking.date === quota.period || booking.date.slice(0, 7) === quota.period)
        .reduce((sum, booking) => sum + booking.pax, 0),
    }));
}

/** Batas kuota yang berlaku untuk satu paket, untuk kalender di landing. */
export async function packageAvailability(packageId: string) {
  const [quotas, bookings] = await Promise.all([readQuotaRows(), readBookings()]);
  return computeLimits(quotas, bookings).filter(
    (limit) => limit.packageId === packageId || limit.packageId === ALL_PACKAGES,
  );
}

/** Harga alat tambahan dihitung dari katalog. Alat yang sudah termasuk paket tidak dihitung. */
async function priceExtraGear(tour: TourPackage, cart: Record<string, number>) {
  const entries = Object.entries(cart).filter(([, quantity]) => Number.isInteger(quantity) && quantity > 0);
  if (entries.length === 0) return { label: '', perDay: 0 };

  const products = await readCatalog();
  const lines = entries.flatMap(([id, quantity]) => {
    const product = products.find((entry) => entry.id === id);
    if (!product) return [];
    const kind = gearKindFor(product.name);
    if (kind && tour.includedGear.includes(kind)) return [];
    return [{ label: `${quantity}× ${product.name}`, perDay: product.pricePerDay * quantity }];
  });
  return {
    label: lines.map((line) => line.label).join(', '),
    perDay: lines.reduce((sum, line) => sum + line.perDay, 0),
  };
}

/** Mencatat pesanan paket wisata baru dengan status Menunggu konfirmasi. Harga dihitung ulang di sini. */
export async function createTourBooking(input: TourBookingInput) {
  const { packageId, date, people, cart = {}, contact } = input ?? ({} as TourBookingInput);

  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date <= todayInJakarta()) {
    throw new BookingInputError('Tanggal paling cepat besok.');
  }
  if (!Number.isInteger(people) || people < LIMITS.people.min || people > LIMITS.people.max) {
    throw new BookingInputError(`Jumlah peserta ${LIMITS.people.min} sampai ${LIMITS.people.max} orang.`);
  }
  const name = cleanText(contact?.name, 80);
  const phone = cleanPhone(contact?.phone);
  if (!name || phone.length < 9) {
    throw new BookingInputError('Nama dan nomor WhatsApp wajib diisi.');
  }

  // Cek kuota dan catat pesanan dalam satu giliran, supaya kursi terakhir tidak dipesan dua orang.
  return inTurn('bookings', () => placeBooking({ packageId, date, people, cart, contact }, name, phone));
}

async function placeBooking({ packageId, date, people, cart = {}, contact }: TourBookingInput, name: string, phone: string) {
  const [quotas, bookings, { packages }] = await Promise.all([readQuotaRows(), readBookings(), readSiteContent()]);
  const tour = packages.find((item) => item.id === packageId);
  if (!tour) throw new BookingInputError('Paket ini sudah tidak tersedia. Pilih paket lain.', 409);
  const left = remainingSeats(computeLimits(quotas, bookings), packageId, date);
  if (left !== null && people > left) {
    throw new BookingInputError(
      left === 0
        ? 'Tanggal ini sudah penuh. Pilih tanggal lain.'
        : `Tempat di tanggal ini tinggal ${left} orang. Kurangi peserta atau pilih tanggal lain.`,
      409,
    );
  }

  const gear = await priceExtraGear(tour, cart);
  const total = tour.pricePerPerson * people + gear.perDay * tour.days;

  const existing = new Set(bookings.map((booking) => booking.code));
  let code = newBookingCode('TRP');
  while (existing.has(code)) code = newBookingCode('TRP');

  await sheetsApi().spreadsheets.values.append({
    spreadsheetId: getSpreadsheetId(),
    range: 'Bookings!A:A',
    // RAW supaya nomor WhatsApp tetap teks (angka 0 di depan tidak hilang).
    valueInputOption: 'RAW',
    insertDataOption: 'INSERT_ROWS',
    requestBody: {
      values: [
        [
          code,
          timestamp(),
          packageId,
          tour.name.id,
          date,
          people,
          name,
          phone,
          cleanText(contact.email, 120),
          cleanText(contact.pickup, 200),
          cleanText(contact.notes, 500),
          gear.label,
          total,
          BOOKING_STATUS.waiting,
          '',
          '',
          '',
        ],
      ],
    },
  });

  return { code, total };
}

/** Mengubah status satu pesanan. Kolom lain diubah hanya kalau diisi. */
export async function updateBooking(
  booking: TourBooking,
  changes: { status?: BookingStatusKey; remark?: string; paymentMethod?: string; paidAt?: string },
) {
  const data = [
    changes.status && { range: `Bookings!N${booking.row}`, values: [[BOOKING_STATUS[changes.status]]] },
    changes.remark !== undefined && { range: `Bookings!O${booking.row}`, values: [[changes.remark]] },
    changes.paymentMethod !== undefined && { range: `Bookings!P${booking.row}`, values: [[changes.paymentMethod]] },
    changes.paidAt !== undefined && { range: `Bookings!Q${booking.row}`, values: [[changes.paidAt]] },
  ].filter((entry) => !!entry);

  await sheetsApi().spreadsheets.values.batchUpdate({
    spreadsheetId: getSpreadsheetId(),
    requestBody: { valueInputOption: 'RAW', data },
  });
}

/** Mencatat uang yang masuk untuk paket wisata: satu baris di Cashflow, lalu statusnya jadi Lunas. Aman dipanggil berkali-kali. */
export const markBookingPaid = (code: string, payment: Payment) => inTurn('bookings', () => recordPayment(code, payment));

async function recordPayment(code: string, payment: Payment) {
  const booking = await findBooking(code);
  if (!booking) {
    console.error(`Pembayaran ${payment.ref ?? ''} masuk untuk pesanan yang tidak ada: ${code}`);
    return;
  }
  const open = booking.status === 'unpaid';
  if (!open && !payment.ref) return;

  // Uangnya sudah diterima Midtrans, jadi selalu dicatat, juga kalau pesanannya sudah dibatalkan atau sudah lunas.
  if (!(await isLogged(payment))) {
    const type = open ? 'Pelunasan Trip' : booking.status === 'paid' ? 'Trip dibayar dobel, perlu dikembalikan' : 'Trip batal dibayar, perlu dikembalikan';
    await logPayment(code, booking.name, type, payment);
  }
  if (open) await updateBooking(booking, { status: 'paid', paymentMethod: payment.method, paidAt: timestamp() });
}

export { timestamp as bookingTimestamp };
