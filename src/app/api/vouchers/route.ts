import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import { google } from 'googleapis';
import { cleanText } from '@/lib/clean-text';
import { getSpreadsheetId, googleCredentials, sheetsApi } from '@/lib/google-sheets';
import { inTurn } from '@/lib/in-turn';

export const dynamic = 'force-dynamic';

export async function GET() {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const SPREADSHEET_ID = getSpreadsheetId();

    const auth = new google.auth.GoogleAuth({
      ...googleCredentials(),
      scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
    });

    const sheets = google.sheets({ version: 'v4', auth });
    
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: 'Vouchers!A:E',
    });

    const rows = res.data.values || [];
    const vouchersData = rows.length > 0 && rows[0][0] === 'Kode_Voucher' ? rows.slice(1) : rows;

    const result = [];
    for (const row of vouchersData) {
      if (!row || row.length === 0 || !row[0]) continue;
      
      const code = row[0];
      const type = row[1]; // Nominal / Persen
      const value = parseInt(row[2]) || 0;
      const status = row[3] ? row[3].toString().trim().toLowerCase() : ''; // Aktif / Active
      const notes = row[4] || '';

      if (status === 'aktif' || status === 'active') {
        result.push({
          code: code.toUpperCase(),
          type,
          value,
          notes
        });
      }
    }

    return NextResponse.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Error fetching vouchers API:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

const reply = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });

/** Baris voucher (nomor baris di sheet, mulai dari 1) dengan kode yang sama, tanpa melihat status. */
async function rowsOf(code: string) {
  const res = await sheetsApi().spreadsheets.values.get({ spreadsheetId: getSpreadsheetId(), range: 'Vouchers!A:A' });
  return (res.data.values ?? []).flatMap(([value], index) =>
    index > 0 && String(value ?? '').trim().toUpperCase() === code ? [index + 1] : [],
  );
}

/** Dashboard: voucher baru, langsung aktif. */
export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const input = (await request.json().catch(() => null)) ?? {};
  const code = String(input.code ?? '').trim().toUpperCase();
  const type = input.type === 'Persen' ? 'Persen' : 'Nominal';
  const value = Number(input.value);
  if (!/^[A-Z0-9-]{3,20}$/.test(code)) return reply('Kode voucher 3 sampai 20 huruf atau angka, tanpa spasi.');
  if (!Number.isInteger(value) || value < 1 || value > (type === 'Persen' ? 100 : 100_000_000)) {
    return reply(type === 'Persen' ? 'Potongan 1 sampai 100 persen.' : 'Isi potongan dalam rupiah, misalnya 20000.');
  }

  try {
    return await inTurn('vouchers', async () => {
      if ((await rowsOf(code)).length > 0) return reply('Kode voucher ini sudah ada.', 409);
      await sheetsApi().spreadsheets.values.append({
        spreadsheetId: getSpreadsheetId(),
        range: 'Vouchers!A:E',
        valueInputOption: 'RAW',
        insertDataOption: 'INSERT_ROWS',
        requestBody: { values: [[code, type, value, 'Aktif', cleanText(input.notes, 100)]] },
      });
      return NextResponse.json({ success: true });
    });
  } catch (error) {
    console.error('Gagal menyimpan voucher:', error);
    return reply('Voucher belum tersimpan. Coba lagi.', 502);
  }
}

/** Dashboard: hapus voucher. Pesanan lama yang sudah memakainya tidak berubah. */
export async function DELETE(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const { code } = (await request.json().catch(() => null)) ?? {};
  try {
    return await inTurn('vouchers', async () => {
      const rows = await rowsOf(String(code ?? '').trim().toUpperCase());
      if (rows.length === 0) return reply('Voucher ini sudah dihapus.', 404);
      const sheets = sheetsApi();
      const spreadsheetId = getSpreadsheetId();
      const meta = await sheets.spreadsheets.get({ spreadsheetId, fields: 'sheets.properties(sheetId,title)' });
      const sheetId = meta.data.sheets?.find((sheet) => sheet.properties?.title === 'Vouchers')?.properties?.sheetId;
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: {
          // Dari bawah ke atas, supaya nomor baris yang belum dihapus tidak bergeser.
          requests: rows
            .reverse()
            .map((row) => ({ deleteDimension: { range: { sheetId, dimension: 'ROWS', startIndex: row - 1, endIndex: row } } })),
        },
      });
      return NextResponse.json({ success: true });
    });
  } catch (error) {
    console.error('Gagal menghapus voucher:', error);
    return reply('Voucher belum terhapus. Coba lagi.', 502);
  }
}
