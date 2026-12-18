import { NextResponse } from 'next/server';
import { markOrderPaid } from '@/lib/orders/payment';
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
        // Lewati kalau sudah Lunas, karena halaman bayar di landing juga bisa mencatatnya lebih dulu.
        await markOrderPaid(orderId, nominalPaid);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Midtrans Webhook Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
