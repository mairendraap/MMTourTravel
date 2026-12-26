import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import { textCell } from '@/lib/clean-text';
import { google } from 'googleapis';
import { getSpreadsheetId, googleCredentials } from '@/lib/google-sheets';

export const dynamic = 'force-dynamic';

async function getAuth() {
  return new google.auth.GoogleAuth({
    ...googleCredentials(),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
}

// GET all active trips (Status != 'Selesai')
export async function GET() {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const auth = await getAuth();
    const sheets = google.sheets({ version: 'v4', auth });
    
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: getSpreadsheetId(),
      range: 'Trips!A:G',
    });

    const rows = res.data.values || [];
    const data = rows.length > 0 && rows[0][0] === 'Trip_ID' ? rows.slice(1) : rows;

    const trips = data.map((row, index) => ({
      rowIndex: index + 2, // +2 because header is row 1, data starts at row 2
      id: row[0],
      agen: row[1] || '',
      whatsapp: row[2] || '',
      keterangan: row[3] || '',
      mulai: row[4] || '',
      selesai: row[5] || '',
      status: row[6] || 'Aktif',
    })).filter(trip => trip.id); // Return all trips that have an ID

    return NextResponse.json({ success: true, data: trips });
  } catch (error: any) {
    console.error('Error fetching trips API:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST new trip
export async function POST(req: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const body = await req.json();
    const { agen, whatsapp, keterangan, mulai, selesai } = body;
    
    if (!agen || !mulai || !selesai) {
      return NextResponse.json({ success: false, error: 'Data tidak lengkap' }, { status: 400 });
    }

    const auth = await getAuth();
    const sheets = google.sheets({ version: 'v4', auth });
    
    const tripId = `TRIP-${Date.now()}`;
    
    await sheets.spreadsheets.values.append({
      spreadsheetId: getSpreadsheetId(),
      range: 'Trips!A:G',
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[tripId, agen, textCell(whatsapp), keterangan, textCell(mulai), textCell(selesai), 'Aktif']],
      },
    });

    return NextResponse.json({ success: true, tripId });
  } catch (error: any) {
    console.error('Error adding trip API:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PUT to update trip (e.g. Selesai)
export async function PUT(req: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const body = await req.json();
    const { rowIndex, agen, whatsapp, keterangan, mulai, selesai, status } = body;
    
    if (!rowIndex) {
      return NextResponse.json({ success: false, error: 'Row index required' }, { status: 400 });
    }

    const auth = await getAuth();
    const sheets = google.sheets({ version: 'v4', auth });
    
    // We only update columns B to G (Agen to Status) to keep ID intact
    await sheets.spreadsheets.values.update({
      spreadsheetId: getSpreadsheetId(),
      range: `Trips!B${rowIndex}:G${rowIndex}`,
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[agen, textCell(whatsapp), keterangan, textCell(mulai), textCell(selesai), status]],
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error updating trip API:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE to remove trip
export async function DELETE(req: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const { searchParams } = new URL(req.url);
    const rowIndex = searchParams.get('rowIndex');
    
    if (!rowIndex) {
      return NextResponse.json({ success: false, error: 'Row index required' }, { status: 400 });
    }

    const auth = await getAuth();
    const sheets = google.sheets({ version: 'v4', auth });
    
    // Google Sheets API doesn't easily delete a specific row via values.clear or values.update without leaving empty rows.
    // We will clear the row for now. A better approach is batchUpdate to deleteDimension, but clearing is safer here.
    // Actually, setting status to 'Deleted' might be better, or clearing the row.
    // Let's clear the row content.
    await sheets.spreadsheets.values.clear({
      spreadsheetId: getSpreadsheetId(),
      range: `Trips!A${rowIndex}:G${rowIndex}`,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting trip API:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
