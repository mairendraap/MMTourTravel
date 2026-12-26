import { settleItems } from '@/utils/order-utils';
import { jakartaStamp } from '@/lib/jakarta-time';
import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import { inTurn } from '@/lib/in-turn';
import { google } from 'googleapis';
import { getSpreadsheetId, googleCredentials } from '@/lib/google-sheets';
import { saveUpload } from '@/lib/uploads';
import { revalidateTag } from 'next/cache';
import { CATALOG_TAG } from '@/lib/catalog/sheet-catalog';
import path from 'path';

export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  return inTurn('orders', () => completeOrder(request));
}

async function completeOrder(request: Request) {
  try {
    let { orderId, transType, paymentMethod, nominalPaid, customerName, photoProofUrl, isUnpaidReturn, updatedPaymentStatus, signatureUrl } = await request.json();
    if (!orderId) {
      return NextResponse.json({ success: false, error: 'Order ID is required' }, { status: 400 });
    }

    const saveImageLocally = (base64Image: string, fileName: string) => {
      try {
        return saveUpload(fileName, base64Image);
      } catch (e) {
        console.error('Save local error:', e);
        return 'Gagal Upload';
      }
    };

    if (photoProofUrl && photoProofUrl.startsWith('data:image')) {
      photoProofUrl = saveImageLocally(photoProofUrl, `TRANSFER_COMPLETE_${orderId}.jpg`) || 'Gagal Upload';
    }

    const SPREADSHEET_ID = getSpreadsheetId();

    const auth = new google.auth.GoogleAuth({
      ...googleCredentials(),
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    const sheets = google.sheets({ version: 'v4', auth });

    // Fetch Orders, Schedule, and Catalog to find rows to update
    const [ordersRes, scheduleRes, catalogRes] = await Promise.all([
      sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: 'Orders!A:W' }),
      sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: 'Schedule!A:F' }),
      sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: 'Catalog!A:E' })
    ]);

    const orderRows = ordersRes.data.values || [];
    const scheduleRows = scheduleRes.data.values || [];
    const catalogRows = catalogRes.data.values || [];

    // Find Order Row
    const orderIndex = orderRows.findIndex(row => row[0] === orderId);
    if (orderIndex === -1) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
    }
    const orderRowNumber = orderIndex + 1; // 1-indexed for Sheets

    // Find Schedule Rows matching this orderId
    const scheduleRowUpdates: any[] = [];
    const catalogItemIdsToFree: string[] = [];
    
    scheduleRows.forEach((row, idx) => {
      if (row[2] === orderId) { // Column C is Order_ID
        scheduleRowUpdates.push({
          range: `Schedule!F${idx + 1}`, // Column F is Status
          values: [['Selesai']]
        });
        if (row[1] && row[1] !== 'CUSTOM') { // Column B is Item_ID
          catalogItemIdsToFree.push(row[1]);
        }
      }
    });

    // Fallback: If no items found in schedule (due to previous bug), extract from Orders JSON
    if (catalogItemIdsToFree.length === 0) {
      const itemsJsonStr = orderRows[orderIndex][21]; // Column V
      if (itemsJsonStr) {
        try {
          const itemsArr = JSON.parse(itemsJsonStr);
          itemsArr.forEach((item: any) => {
            const catId = item.catalogId || item.id;
            if (!item.isCustom && catId) {
              catalogItemIdsToFree.push(catId);
            }
          });
        } catch (e) {
          console.error("Failed to parse items JSON from Orders sheet", e);
        }
      }
    }

    // Find Catalog Rows to free
    const catalogRowUpdates: any[] = [];
    catalogItemIdsToFree.forEach(catId => {
      const catIdx = catalogRows.findIndex(row => row[0] === catId);
      if (catIdx !== -1) {
        catalogRowUpdates.push({
          range: `Catalog!E${catIdx + 1}`, // Column E is Stok_Tersedia / Status
          // Unit yang sudah dipesan orang lain untuk tanggal berikutnya tetap terkunci.
          values: [[scheduleRows.some(row => row[1] === catId && row[2] !== orderId && row[5] === 'Book') ? 'Book' : 'Tersedia']]
        });
      }
    });

    // Batch Update Orders and Catalog
    const orderStatus = isUnpaidReturn ? 'Selesai (Belum Lunas)' : 'Selesai';
    const payStatus = updatedPaymentStatus || (isUnpaidReturn ? (orderRows[orderIndex][12] || 'Belum Lunas') : 'Lunas');

    const data = [
      { range: `Orders!I${orderRowNumber}`, values: [[orderStatus]] }, // Column I is Status
      { range: `Orders!M${orderRowNumber}`, values: [[payStatus]] },   // Column M is Payment Status
      ...scheduleRowUpdates,
      ...catalogRowUpdates
    ];

    if (!isUnpaidReturn && orderRows[orderIndex][21]) {
      data.push({ range: `Orders!V${orderRowNumber}`, values: [[settleItems(orderRows[orderIndex][21])]] }); // Column V is Items JSON
    }

    if (paymentMethod) {
      data.push({ range: `Orders!U${orderRowNumber}`, values: [[paymentMethod]] }); // Column U is Pelunasan Method
    }

    if (photoProofUrl) {
      data.push({ range: `Orders!R${orderRowNumber}`, values: [[photoProofUrl]] }); // Column R is transfer proof
    }

    if (signatureUrl) {
      data.push({ range: `Orders!W${orderRowNumber}`, values: [[signatureUrl]] }); // Column W is Signature
    }

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        valueInputOption: 'USER_ENTERED',
        data: data
      }
    });

    // Log to Cashflow if there's payment
    if (nominalPaid > 0) {
      const { date: dateStr, time: timeStr } = jakartaStamp();

      await sheets.spreadsheets.values.append({
        spreadsheetId: SPREADSHEET_ID,
        range: 'Cashflow!A:A',
        valueInputOption: 'USER_ENTERED',
        insertDataOption: 'INSERT_ROWS',
        requestBody: {
          values: [
            [
              dateStr,
              timeStr,
              orderId,
              customerName || 'Customer',
              transType || 'Pelunasan',
              paymentMethod || 'Cash',
              nominalPaid,
              photoProofUrl || ''
            ]
          ]
        }
      });
    }



    // Alat kembali tersedia: landing membaca ulang katalog di kunjungan berikutnya.
    revalidateTag(CATALOG_TAG, { expire: 0 });

    return NextResponse.json({ success: true, message: 'Order marked as Selesai' });
  } catch (error: any) {
    console.error('Error completing order:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
