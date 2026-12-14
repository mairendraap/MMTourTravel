import { NextResponse } from 'next/server';
import { google } from 'googleapis';
import path from 'path';
import crypto from 'crypto';

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    
    // Validate Signature Key
    // signature_key = SHA512(order_id + status_code + gross_amount + server_key)
    const serverKey = process.env.MIDTRANS_SERVER_KEY || '';
    const signatureInput = `${payload.order_id}${payload.status_code}${payload.gross_amount}${serverKey}`;
    const expectedSignature = crypto.createHash('sha512').update(signatureInput).digest('hex');

    if (payload.signature_key !== expectedSignature) {
      return NextResponse.json({ success: false, error: 'Invalid signature' }, { status: 403 });
    }

    const transactionStatus = payload.transaction_status;
    const fraudStatus = payload.fraud_status;
    const orderId = payload.custom_field1; // We stored the original Order ID here
    const nominalPaid = parseFloat(payload.gross_amount);

    if (transactionStatus === 'capture' || transactionStatus === 'settlement') {
      if (fraudStatus === 'challenge') {
        // Handle challenge if needed
      } else {
        // Payment is completely successful
        await processPaymentSuccess(orderId, nominalPaid, payload);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Midtrans Webhook Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

async function processPaymentSuccess(orderId: string, nominalPaid: number, payload: any) {
  const SPREADSHEET_ID = '1fOiFNf62ujrr34y0uftMa-V69QvntSSh_lAtntUyTs4';
  const CREDENTIALS_PATH = path.join(process.cwd(), 'mmtourandtravel-dashboard-22f942009b59.json');

  const auth = new google.auth.GoogleAuth({
    keyFile: CREDENTIALS_PATH,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  const sheets = google.sheets({ version: 'v4', auth });

  // 1. Fetch Orders to find row
  const ordersRes = await sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: 'Orders!A:M' });
  const orderRows = ordersRes.data.values || [];
  
  const orderIndex = orderRows.findIndex(row => row[0] === orderId);
  if (orderIndex === -1) return;
  const orderRowNumber = orderIndex + 1;
  const customerName = orderRows[orderIndex][3]; // Customer name column

  // We don't automatically complete the order (Status -> Selesai), 
  // we ONLY update Payment Status -> 'Lunas'
  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `Orders!M${orderRowNumber}`, // Column M is Payment Status
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [['Lunas']] }
  });

  // 2. Log to Cashflow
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
          'Pelunasan / QRIS',
          'QRIS Midtrans',
          nominalPaid,
          'Midtrans Auto-Verified'
        ]
      ]
    }
  });
}
