import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin-auth';
import { readSiteContent } from '@/lib/content/sheet-content';
import { getSpreadsheetId, sheetsApi } from '@/lib/google-sheets';
import { readQuotaRows } from '@/lib/tours/bookings';
import { ALL_PACKAGES } from '@/lib/tours/quota';

export const dynamic = 'force-dynamic';

const unauthorized = () => NextResponse.json({ success: false, error: 'Silakan login dulu.' }, { status: 401 });

/** Dashboard: tambah batas kuota. Periode YYYY-MM (sebulan) atau YYYY-MM-DD (satu tanggal). */
export async function POST(request: Request) {
  if (!(await isAdmin())) return unauthorized();
  const { packageId, period, maxPax, note = '' } = await request.json().catch(() => ({}));
  const pkg = String(packageId ?? '').trim().toLowerCase();
  if (pkg !== ALL_PACKAGES && !(await readSiteContent()).all.package.some((tour) => tour.id === pkg)) return NextResponse.json({ success: false, error: 'Paket tidak dikenal.' }, { status: 400 });
  if (!/^\d{4}-\d{2}(-\d{2})?$/.test(String(period))) {
    return NextResponse.json({ success: false, error: 'Periode harus YYYY-MM atau YYYY-MM-DD.' }, { status: 400 });
  }
  if (!Number.isInteger(maxPax) || maxPax < 0) {
    return NextResponse.json({ success: false, error: 'Maksimal pax harus angka 0 atau lebih.' }, { status: 400 });
  }

  await sheetsApi().spreadsheets.values.append({
    spreadsheetId: getSpreadsheetId(),
    range: 'Kuota!A:A',
    valueInputOption: 'RAW',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [[pkg, period, maxPax, String(note).trim()]] },
  });
  return NextResponse.json({ success: true });
}

/** Dashboard: hapus satu baris kuota. Periodenya dicocokkan dulu supaya tidak salah baris. */
export async function DELETE(request: Request) {
  if (!(await isAdmin())) return unauthorized();
  const { row, period } = await request.json().catch(() => ({}));
  const target = (await readQuotaRows()).find((quota) => quota.row === row && quota.period === period);
  if (!target) return NextResponse.json({ success: false, error: 'Baris kuota sudah berubah. Muat ulang halaman.' }, { status: 409 });

  const sheets = sheetsApi();
  const spreadsheetId = getSpreadsheetId();
  const meta = await sheets.spreadsheets.get({ spreadsheetId, fields: 'sheets.properties(sheetId,title)' });
  const sheetId = meta.data.sheets?.find((sheet) => sheet.properties?.title === 'Kuota')?.properties?.sheetId;
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: { requests: [{ deleteDimension: { range: { sheetId, dimension: 'ROWS', startIndex: target.row - 1, endIndex: target.row } } }] },
  });
  return NextResponse.json({ success: true });
}
