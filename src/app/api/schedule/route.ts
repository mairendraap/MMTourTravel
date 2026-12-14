import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import path from 'path';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const SPREADSHEET_ID = '1fOiFNf62ujrr34y0uftMa-V69QvntSSh_lAtntUyTs4';
    const CREDENTIALS_PATH = path.join(process.cwd(), 'mmtourandtravel-dashboard-22f942009b59.json');

    const auth = new google.auth.GoogleAuth({
      keyFile: CREDENTIALS_PATH,
      scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
    });

    const sheets = google.sheets({ version: 'v4', auth });
    
    const ordersRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: 'Orders!A:M',
    });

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
        // Parse "1x Sony A7III, 1x Baterai" into individual items
        const itemsList = itemsString.split(',').map((s: string) => s.trim());
        
        for (const rawItem of itemsList) {
           // Strip the quantity (e.g. "1x ", "2 x ") to group by the underlying item name
           let itemName = rawItem.replace(/^\d+\s*x\s*/i, '').trim();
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

    return NextResponse.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Error fetching schedule API:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
