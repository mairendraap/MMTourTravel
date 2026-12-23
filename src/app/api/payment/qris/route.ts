import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';

const midtransClient = require('midtrans-client');

export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const { orderId, grossAmount, customerName, customerPhone } = await request.json();

    if (!orderId || !grossAmount) {
      return NextResponse.json({ success: false, error: 'orderId dan grossAmount diperlukan' }, { status: 400 });
    }

    // Midtrans Core API setup
    const coreApi = new midtransClient.CoreApi({
      isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
      serverKey: process.env.MIDTRANS_SERVER_KEY || '',
      clientKey: process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || ''
    });

    const timestamp = new Date().getTime();
    // Unique order ID per transaction attempt to prevent Midtrans duplicate order ID error
    // For QRIS, if the previous transaction is still pending, reusing the same order_id will fail.
    const midtransOrderId = `${orderId}-${timestamp}`; 

    const parameter = {
      payment_type: 'gopay',
      transaction_details: {
        gross_amount: grossAmount,
        order_id: midtransOrderId
      },
      customer_details: {
        first_name: customerName || 'Customer',
        phone: customerPhone || ''
      },
      custom_field1: orderId // Store the actual Order ID in custom_field1 for webhook reconciliation
    };

    const chargeResponse = await coreApi.charge(parameter);

    if (chargeResponse.status_code === '201') {
      // Find the QR code URL from actions
      const actions = chargeResponse.actions || [];
      const qrAction = actions.find((action: any) => action.name === 'generate-qr-code');
      
      if (qrAction && qrAction.url) {
        return NextResponse.json({
          success: true,
          qrCodeUrl: qrAction.url,
          midtransOrderId: midtransOrderId,
          transactionId: chargeResponse.transaction_id
        });
      }
    }

    return NextResponse.json({ 
      success: false, 
      error: 'Gagal mendapatkan QR Code',
      details: chargeResponse
    }, { status: 400 });

  } catch (error: any) {
    console.error('Error generating QRIS:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
