import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';

const midtransClient = require('midtrans-client');

export async function GET(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const orderId = searchParams.get('orderId');

  if (!orderId) {
    return NextResponse.json({ success: false, error: 'orderId diperlukan' }, { status: 400 });
  }

  try {
    const coreApi = new midtransClient.CoreApi({
      isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
      serverKey: process.env.MIDTRANS_SERVER_KEY || '',
      clientKey: process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || ''
    });

    const statusResponse = await coreApi.transaction.status(orderId);
    
    return NextResponse.json({ 
      success: true, 
      transaction_status: statusResponse.transaction_status,
      fraud_status: statusResponse.fraud_status 
    });
  } catch (error: any) {
    // If 404, it just means the transaction is not yet created on Midtrans or not found, we return pending
    if (error.httpStatusCode === 404) {
      return NextResponse.json({ success: true, transaction_status: 'pending' });
    }
    console.error('Error checking Midtrans status:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
