import { NextResponse } from 'next/server';
import { recordQris } from '@/lib/orders/lookup';
import { codeFromTransaction, midtransReady, paymentState } from '@/lib/orders/payment';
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

    // order_id ikut ditandatangani Midtrans, jadi aman dipakai untuk mencari pesanannya. QR dari kasir dilewati.
    const code = codeFromTransaction(payload.order_id);
    if (code && paymentState(payload) === 'paid') await recordQris(code, Number(payload.gross_amount), payload.order_id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Midtrans Webhook Error:', error);
    return NextResponse.json({ success: false, error: 'Gagal memproses notifikasi.' }, { status: 500 });
  }
}
