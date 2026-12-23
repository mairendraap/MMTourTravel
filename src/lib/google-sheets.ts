import { google } from 'googleapis';
import path from 'path';

// File kunci lama. Dipakai hanya kalau GOOGLE_CLIENT_EMAIL dan GOOGLE_PRIVATE_KEY belum diisi.
const LEGACY_KEY_FILE = path.join(process.cwd(), 'mmtourandtravel-dashboard-22f942009b59.json');

/** ID spreadsheet database, dari SPREADSHEET_ID di .env.local. */
export function getSpreadsheetId(): string {
  const id = process.env.SPREADSHEET_ID?.trim();
  if (!id) {
    throw new Error('SPREADSHEET_ID belum diisi di .env.local.');
  }
  return id;
}

/**
 * Kredensial akun layanan Google untuk `new google.auth.GoogleAuth({ ...googleCredentials(), scopes })`.
 * Diambil dari GOOGLE_CLIENT_EMAIL dan GOOGLE_PRIVATE_KEY di .env.local.
 */
export function googleCredentials() {
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.GOOGLE_PRIVATE_KEY;

  if (clientEmail && privateKey) {
    return {
      credentials: {
        client_email: clientEmail,
        // Di file .env, baris baru di dalam kunci sering tertulis sebagai "\n".
        private_key: privateKey.replace(/\\n/g, '\n'),
      },
    };
  }

  return { keyFile: LEGACY_KEY_FILE };
}

/** Klien Google Sheets dengan akses baca-tulis. */
export function sheetsApi() {
  return google.sheets({
    version: 'v4',
    auth: new google.auth.GoogleAuth({
      ...googleCredentials(),
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    }),
  });
}
