import { google } from 'googleapis';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

import path from 'path';
import { Readable } from 'stream';

const SPREADSHEET_ID = '1fOiFNf62ujrr34y0uftMa-V69QvntSSh_lAtntUyTs4';
const CREDENTIALS_PATH = path.join(process.cwd(), 'mmtourandtravel-dashboard-22f942009b59.json');

const auth = new google.auth.GoogleAuth({
  keyFile: CREDENTIALS_PATH,
  scopes: ['https://www.googleapis.com/auth/spreadsheets']
});

const sheets = google.sheets({ version: 'v4', auth });

export async function POST(request: Request) {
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

    const saveImageLocally = async (base64Image: string, fileName: string) => {
      try {
        const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');
        const fs = require('fs');
        const path = require('path');
        
        const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
        if (!fs.existsSync(uploadsDir)) {
          fs.mkdirSync(uploadsDir, { recursive: true });
        }
        
        const filePath = path.join(uploadsDir, fileName);
        fs.writeFileSync(filePath, buffer);
        
        return `/uploads/${fileName}`;
      } catch (e) {
        console.error('Save local error:', e);
        return 'Gagal Upload';
      }
    };

    let ktpLink = 'Tidak Ada';
    let customerLink = 'Tidak Ada';
    
    if (photoKtp && photoKtp.startsWith('data:image')) {
      ktpLink = await saveImageLocally(photoKtp, `KTP_PICKUP_${orderId}.jpg`) || 'Gagal Upload';
    }
    
    if (photoCustomer && photoCustomer.startsWith('data:image')) {
      customerLink = await saveImageLocally(photoCustomer, `WAJAH_PICKUP_${orderId}.jpg`) || 'Gagal Upload';
    }

    let proofLink = photoProofUrl || '';
    if (photoProofUrl && photoProofUrl.startsWith('data:image')) {
      proofLink = await saveImageLocally(photoProofUrl, `TRANSFER_PICKUP_${orderId}.jpg`) || 'Gagal Upload';
    }

    // 1. Update Orders sheet — find ALL rows with this orderId (handles legacy duplicates)
    const ordersRes = await sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: 'Orders!A:W' });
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
    rowToUpdate[8] = 'Sedang Disewa';
    if (photoCustomer && photoCustomer.startsWith('data:image')) rowToUpdate[10] = customerLink;
    if (photoKtp && photoKtp.startsWith('data:image')) rowToUpdate[11] = ktpLink;
    if (paymentStatus) rowToUpdate[12] = paymentStatus;
    if (proofLink) rowToUpdate[17] = proofLink;
    if (paymentStatus === 'Lunas') rowToUpdate[20] = paymentMethod;
    if (signatureUrl) rowToUpdate[22] = signatureUrl;

    // Update ALL matching rows (handles duplicates)
    const batchData = matchingIndices.map(idx => ({
      range: `Orders!A${idx + 1}:W${idx + 1}`,
      values: [rowToUpdate]
    }));

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        valueInputOption: 'USER_ENTERED',
        data: batchData
      }
    });

    // 2. Update Schedule sheet
    const scheduleRes = await sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: 'Schedule!A:F' });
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
        spreadsheetId: SPREADSHEET_ID,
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
          spreadsheetId: SPREADSHEET_ID,
          requestBody: {
            valueInputOption: 'USER_ENTERED',
            data: dpBatchData
          }
       });
    }

    // 4. Log to Cashflow if there's payment
    if (nominalPaid > 0) {
      const now = new Date(new Date().toLocaleString("en-US", {timeZone: "Asia/Jakarta"}));
      const dateStr = now.toISOString().split('T')[0];
      const timeStr = now.toTimeString().split(' ')[0];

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
              transType || (paymentStatus === 'DP' ? 'DP' : 'Pelunasan'),
              paymentMethod || 'Cash',
              nominalPaid,
              proofLink || ''
            ]
          ]
        }
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error on pickup API:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
