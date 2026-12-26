import { settleItems } from '@/utils/order-utils';
import { jakartaStamp } from '@/lib/jakarta-time';
import { google } from 'googleapis';
import { getSpreadsheetId, googleCredentials } from '@/lib/google-sheets';
import { saveProof, saveUpload, sheetLink } from '@/lib/uploads';
import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';
import { textCell } from '@/lib/clean-text';
import { inTurn } from '@/lib/in-turn';
import { forgetQris } from '@/lib/orders/payment';

export const dynamic = 'force-dynamic';

import path from 'path';
import { Readable } from 'stream';

const auth = new google.auth.GoogleAuth({
  ...googleCredentials(),
  scopes: ['https://www.googleapis.com/auth/spreadsheets']
});

const sheets = google.sheets({ version: 'v4', auth });

export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  return inTurn('orders', () => pickupOrder(request));
}

async function pickupOrder(request: Request) {
  try {
    const { 
      orderId, 
      photoKtp, 
      photoCustomer, 
      paymentStatus,
      nominalPaid,
      transType,
      paymentMethod,
      customerName,
      photoProofUrl,
      dpNominal,
      signatureUrl
    } = await request.json();
    if (!orderId) {
      return NextResponse.json({ success: false, error: 'orderId diperlukan' }, { status: 400 });
    }

    const saveImageLocally = (base64Image: string, fileName: string) => {
      try {
        return saveUpload(fileName, base64Image);
      } catch (e) {
        console.error('Save local error:', e);
        return 'Gagal Upload';
      }
    };

    let ktpLink = 'Tidak Ada';
    let customerLink = 'Tidak Ada';
    
    if (photoKtp && photoKtp.startsWith('data:image')) {
      ktpLink = saveImageLocally(photoKtp, `KTP_PICKUP_${orderId}.jpg`) || 'Gagal Upload';
    }
    
    if (photoCustomer && photoCustomer.startsWith('data:image')) {
      customerLink = saveImageLocally(photoCustomer, `WAJAH_PICKUP_${orderId}.jpg`) || 'Gagal Upload';
    }

    const proofLink = saveProof(`TRANSFER_PICKUP_${orderId}`, photoProofUrl);

    // 1. Update Orders sheet — find ALL rows with this orderId (handles legacy duplicates)
    const ordersRes = await sheets.spreadsheets.values.get({ spreadsheetId: getSpreadsheetId(), range: 'Orders!A:W' });
    const ordersRows = ordersRes.data.values || [];
    const matchingIndices: number[] = [];
    for (let i = 0; i < ordersRows.length; i++) {
      if (ordersRows[i][0] === orderId) {
        matchingIndices.push(i);
      }
    }

    if (matchingIndices.length === 0) {
      return NextResponse.json({ success: false, error: 'Pesanan tidak ditemukan' }, { status: 404 });
    }
    
    const orderRowIndex = matchingIndices[matchingIndices.length - 1]; // Use the last (most recent) row as primary
    const rowToUpdate = [...ordersRows[orderRowIndex]];
    while(rowToUpdate.length < 23) rowToUpdate.push(''); // Ensure length up to index 22 (Column W)
    for (const column of [1, 2, 4]) rowToUpdate[column] = textCell(rowToUpdate[column]);
    rowToUpdate[8] = 'Sedang Disewa';
    if (photoCustomer && photoCustomer.startsWith('data:image')) rowToUpdate[10] = customerLink;
    if (photoKtp && photoKtp.startsWith('data:image')) rowToUpdate[11] = ktpLink;
    if (paymentStatus) rowToUpdate[12] = paymentStatus;
    if (proofLink) rowToUpdate[17] = proofLink;
    if (paymentStatus === 'Lunas') {
      rowToUpdate[20] = paymentMethod;
      rowToUpdate[21] = settleItems(rowToUpdate[21]);
    }
    if (sheetLink(signatureUrl)) rowToUpdate[22] = signatureUrl;

    // Update ALL matching rows (handles duplicates)
    const batchData = matchingIndices.map(idx => ({
      range: `Orders!A${idx + 1}:W${idx + 1}`,
      values: [rowToUpdate]
    }));

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: getSpreadsheetId(),
      requestBody: {
        valueInputOption: 'USER_ENTERED',
        data: batchData
      }
    });

    // 2. Update Schedule sheet
    const scheduleRes = await sheets.spreadsheets.values.get({ spreadsheetId: getSpreadsheetId(), range: 'Schedule!A:F' });
    const scheduleRows = scheduleRes.data.values || [];
    
    const updates = [];
    for (let i = 0; i < scheduleRows.length; i++) {
      if (scheduleRows[i][2] === orderId) {
        updates.push({
          range: `Schedule!F${i + 1}`,
          values: [['Active']]
        });
      }
    }

    if (updates.length > 0) {
      await sheets.spreadsheets.values.batchUpdate({
        spreadsheetId: getSpreadsheetId(),
        requestBody: {
          valueInputOption: 'USER_ENTERED',
          data: updates
        }
      });
    }

    // 3. Update DP in Orders sheet if dpNominal is provided (and it's a DP payment)
    if (dpNominal && dpNominal > 0 && paymentStatus === 'DP') {
       // Update column P (DP Nominal) for ALL matching rows
       const dpBatchData = matchingIndices.map(idx => ({
         range: `Orders!P${idx + 1}`,
         values: [[dpNominal]]
       }));
       await sheets.spreadsheets.values.batchUpdate({
          spreadsheetId: getSpreadsheetId(),
          requestBody: {
            valueInputOption: 'USER_ENTERED',
            data: dpBatchData
          }
       });
    }

    // 4. Log to Cashflow if there's payment
    if (nominalPaid > 0) {
      const { date: dateStr, time: timeStr } = jakartaStamp();

      await sheets.spreadsheets.values.append({
        spreadsheetId: getSpreadsheetId(),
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
              transType || (paymentStatus === 'DP' ? 'DP' : 'Pelunasan'),
              paymentMethod || 'Cash',
              nominalPaid,
              proofLink || ''
            ]
          ]
        }
      });
    }

    // Tagihan ini sudah tersimpan: QRIS berikutnya untuk pesanan yang sama harus QR baru.
    forgetQris(orderId);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error on pickup API:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
