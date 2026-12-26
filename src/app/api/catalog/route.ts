import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import { google } from 'googleapis';
import { getSpreadsheetId, googleCredentials } from '@/lib/google-sheets';
import { randomInt } from 'crypto';
import { inTurn } from '@/lib/in-turn';
import { revalidateTag } from 'next/cache';
import { CATALOG_TAG } from '@/lib/catalog/sheet-catalog';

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
    
    // Fetch Catalog, Order Dates (start+end), and Order Items in parallel
    const [catalogRes, orderStartRes, orderEndRes, orderItemsRes] = await Promise.all([
      sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: 'Catalog!A:E',
      }),
      sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: 'Orders!B:B', // Column B = Start Date
      }),
      sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: 'Orders!C:C', // Column C = End Date
      }),
      sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: 'Orders!V:V', // Column V = Items JSON
      })
    ]);

    const rows = catalogRes.data.values || [];
    
    // Remove header if first row looks like a header
    const dataRows = rows.length > 0 && (rows[0][0]?.toLowerCase().includes('id') || rows[0][1]?.toLowerCase().includes('kategori')) ? rows.slice(1) : rows;

    // Count rentals and revenue per catalogId - total and per month
    const rentalCounts: Record<string, number> = {};
    const rentalPerMonth: Record<string, Record<string, number>> = {}; // catalogId -> { "YYYY-MM": count }
    const revenueTotal: Record<string, number> = {}; // catalogId -> total revenue
    const revenuePerMonth: Record<string, Record<string, number>> = {}; // catalogId -> { "YYYY-MM": revenue }
    
    const startRows = orderStartRes.data.values || [];
    const endRows = orderEndRes.data.values || [];
    const itemRows = orderItemsRes.data.values || [];
    const maxLen = Math.max(startRows.length, itemRows.length);
    
    for (let i = 0; i < maxLen; i++) {
      const startVal = startRows[i]?.[0] || '';
      const endVal = endRows[i]?.[0] || '';
      const itemsJson = itemRows[i]?.[0] || '';
      
      // Skip header rows
      if (!itemsJson || itemsJson.toLowerCase().includes('items') || startVal.toLowerCase().includes('tanggal') || startVal.toLowerCase().includes('date')) continue;
      
      // Parse month from start date
      let monthKey = '';
      let rentalDays = 1; // minimum 1 day
      if (startVal) {
        try {
          const dStart = new Date(startVal);
          if (!isNaN(dStart.getTime())) {
            monthKey = `${dStart.getFullYear()}-${String(dStart.getMonth() + 1).padStart(2, '0')}`;
            
            // Calculate rental days from start to end
            if (endVal) {
              const dEnd = new Date(endVal);
              if (!isNaN(dEnd.getTime())) {
                const diffMs = dEnd.getTime() - dStart.getTime();
                const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
                rentalDays = Math.max(1, diffDays); // minimum 1 day
              }
            }
          }
        } catch {
          // skip invalid dates
        }
      }
      
      try {
        const items = JSON.parse(itemsJson);
        if (Array.isArray(items)) {
          for (const item of items) {
            const catId = item.catalogId || item.id;
            if (catId) {
              const qty = item.qty || 1;
              const price = item.pricePerDay || 0;
              const totalOut = qty * rentalDays;
              const itemRevenue = price * totalOut;
              
              rentalCounts[catId] = (rentalCounts[catId] || 0) + totalOut;
              revenueTotal[catId] = (revenueTotal[catId] || 0) + itemRevenue;
              
              if (monthKey) {
                if (!rentalPerMonth[catId]) rentalPerMonth[catId] = {};
                rentalPerMonth[catId][monthKey] = (rentalPerMonth[catId][monthKey] || 0) + totalOut;
                
                if (!revenuePerMonth[catId]) revenuePerMonth[catId] = {};
                revenuePerMonth[catId][monthKey] = (revenuePerMonth[catId][monthKey] || 0) + itemRevenue;
              }
            }
          }
        }
      } catch {
        // Skip rows with invalid JSON
      }
    }

    const catalog = dataRows.map((row, index) => {
      let id = row[0] || `CAT-${index}`;
      let category = row[1] || 'Lainnya';
      let name = row[2] || 'Unknown Item';
      let priceStr = row[3] || '0';
      let stock = row[4] || 'Tersedia';

      const price = parseInt(priceStr.replace(/[^0-9]/g, ''), 10) || 0;

      return {
        id,
        category,
        name,
        pricePerDay: price,
        stock: stock.trim(),
        rentalCount: rentalCounts[id] || 0,
        rentalPerMonth: rentalPerMonth[id] || {},
        revenue: revenueTotal[id] || 0,
        revenuePerMonth: revenuePerMonth[id] || {}
      };
    });

    return NextResponse.json({ success: true, data: catalog });
  } catch (error: any) {
    console.error('Error fetching catalog:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const body = await request.json();
    const { name, pricePerDay, category, stock } = body;

    if (!name || pricePerDay == null) {
      return NextResponse.json({ success: false, error: 'Nama dan Harga wajib diisi' }, { status: 400 });
    }

    const SPREADSHEET_ID = getSpreadsheetId();

    const auth = new google.auth.GoogleAuth({
      ...googleCredentials(),
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    const sheets = google.sheets({ version: 'v4', auth });
    
    const id = `CAT-${randomInt(100_000).toString().padStart(5, '0')}`;

    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: 'Catalog!A:E',
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [
          [id, category || 'Lainnya', name, pricePerDay, stock || 'Tersedia']
        ]
      }
    });

    // Stok atau isi katalog berubah: landing membaca ulang katalog di kunjungan berikutnya.
    revalidateTag(CATALOG_TAG, { expire: 0 });

    return NextResponse.json({ success: true, item: { id, category, name, pricePerDay, stock } });
  } catch (error: any) {
    console.error('Error adding to catalog:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  return inTurn('orders', () => updateItem(request));
}

async function updateItem(request: Request) {
  try {
    const body = await request.json();
    const { id, name, pricePerDay, category, stock } = body;

    if (!id || !name || pricePerDay == null) {
      return NextResponse.json({ success: false, error: 'ID, Nama, dan Harga wajib diisi' }, { status: 400 });
    }

    const SPREADSHEET_ID = getSpreadsheetId();

    const auth = new google.auth.GoogleAuth({
      ...googleCredentials(),
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    const sheets = google.sheets({ version: 'v4', auth });
    
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: 'Catalog!A:E',
    });

    const rows = res.data.values || [];
    let rowIndex = -1;
    for (let i = 0; i < rows.length; i++) {
      if (rows[i][0] === id) {
        rowIndex = i + 1; // 1-indexed for Sheets
        break;
      }
    }

    if (rowIndex === -1) {
      return NextResponse.json({ success: false, error: 'Item tidak ditemukan di katalog' }, { status: 404 });
    }

    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `Catalog!A${rowIndex}:E${rowIndex}`,
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [
          [id, category || 'Lainnya', name, pricePerDay, stock || 'Tersedia']
        ]
      }
    });

    // Stok atau isi katalog berubah: landing membaca ulang katalog di kunjungan berikutnya.
    revalidateTag(CATALOG_TAG, { expire: 0 });

    return NextResponse.json({ success: true, item: { id, category, name, pricePerDay, stock } });
  } catch (error: any) {
    console.error('Error updating catalog:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
