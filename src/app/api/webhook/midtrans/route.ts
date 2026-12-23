import { NextResponse } from 'next/server';
import { markPaidByCode } from '@/lib/orders/lookup';
import { midtransReady } from '@/lib/orders/payment';
import { sameText } from '@/lib/admin-session';
import crypto from 'crypto';

export async function POST(request: Request) {
  // Tanpa kunci asli, tanda tangan bisa dihitung siapa saja dan pesanan bisa ditandai lunas palsu.
  if (!midtransReady()) return NextResponse.json({ success: false, error: 'Midtrans belum aktif.' }, { status: 503 });

  try {
    const payload = await request.json();
    
    // Validate Signature Key
    // signature_key = SHA512(order_id + status_code + gross_amount + server_key)
    const serverKey = process.env.MIDTRANS_SERVER_KEY || '';
    const signatureInput = `${payload.order_id}${payload.status_code}${payload.gross_amount}${serverKey}`;
    const expectedSignature = crypto.createHash('sha512').update(signatureInput).digest('hex');

    if (!sameText(String(payload.signature_key ?? ''), expectedSignature)) {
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
        // Kode TRP- dicatat di Bookings, RNT- di Orders. Dilewati kalau sudah Lunas.
        await markPaidByCode(orderId, nominalPaid);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Midtrans Webhook Error:', error);
    return NextResponse.json({ success: false, error: 'Gagal memproses notifikasi.' }, { status: 500 });
  }
}
