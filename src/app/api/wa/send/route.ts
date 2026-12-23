import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';

export async function POST(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const body = await request.json();

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 200000);
    let res: Response;
    try {
      res = await fetch('http://127.0.0.1:3001/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timer);
    }

    let data: any = null;
    try {
      data = await res.json();
    } catch {
      return NextResponse.json({ success: false, error: `Respons WhatsApp Bot tidak valid (HTTP ${res.status}).` }, { status: 502 });
    }

    return NextResponse.json(data);
  } catch (error: any) {
    const isAbort = error?.name === 'AbortError';
    return NextResponse.json({
      success: false,
      error: isAbort
        ? 'Pengiriman WhatsApp timeout. Coba lagi.'
        : 'Server WhatsApp Bot tidak aktif / tidak dapat dihubungi. Pastikan wa-server berjalan (port 3001).'
    }, { status: 503 });
  }
}
