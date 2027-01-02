import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import { google } from 'googleapis';
import { getSpreadsheetId, googleCredentials } from '@/lib/google-sheets';
import { readBookings } from '@/lib/tours/bookings';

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

    const [ordersRes, rawTourBookings] = await Promise.all([
      sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: 'Orders!A:M',
      }),
      readBookings().catch(() => []),
    ]);

    const tourBookings = rawTourBookings
      .filter((b) => b.status === 'waiting' || b.status === 'unpaid' || b.status === 'paid')
      .map((b) => ({
        code: b.code,
        name: b.name,
        packageName: b.packageName,
        date: b.date,
        pax: b.pax,
        total: b.total,
        status: b.status,
      }));

    const ordersRows = ordersRes.data.values || [];
    const ordersData = ordersRows.length > 0 && ordersRows[0][0] === 'Order_ID' ? ordersRows.slice(1) : ordersRows;

    const itemMap = new Map();

    for (const row of ordersData) {
      if (!row || row.length < 10) continue;
      
      const orderId = row[0];
      const startDate = row[1];
      const endDate = row[2];
      const customer = row[3];
      const status = row[8];
      const itemsString = row[9];
      
      // We only want active rentals and bookings
      if (status !== 'Sedang Disewa' && status !== 'Sedang Dipinjam' && status !== 'Book') continue;

      if (itemsString) {
        // "Tenda 4P (1x), Headlamp (2x)" dipecah per alat. Koma di dalam kurung bukan pemisah.
        const itemsList = itemsString.split(/,\s*(?![^()]*\))/g).map((s: string) => s.trim());
        
        for (const rawItem of itemsList) {
           // Jumlahnya dibuang, supaya satu alat jadi satu baris berapa pun jumlah yang disewa.
           let itemName = rawItem.replace(/^\d+\s*x\s*/i, '').replace(/\s*\(\d+x\)$/i, '').trim();
           if (!itemName) continue;
           
           if (!itemMap.has(itemName)) {
             itemMap.set(itemName, {
                id: itemName.toUpperCase().replace(/\s+/g, '-'), // Generate an ID from the name
                name: itemName,
                bookings: []
             });
           }
           
           // Determine color/status classification based on Schedule page logic
           const mappedStatus = (status === 'Book') ? 'Book' : 'Active';

           itemMap.get(itemName).bookings.push({
              id: orderId,
              start: startDate,
              end: endDate,
              status: mappedStatus,
              customer: customer
           });
        }
      }
    }

    const result = Array.from(itemMap.values());
    
    // Sort items alphabetically
    result.sort((a, b) => a.name.localeCompare(b.name));

    return NextResponse.json({ success: true, data: result, tourBookings });
  } catch (error: any) {
    console.error('Error fetching schedule API:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
