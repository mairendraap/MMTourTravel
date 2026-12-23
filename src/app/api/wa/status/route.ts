import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    let res: Response;
    try {
      res = await fetch('http://127.0.0.1:3001/status', {
        headers: { 'Cache-Control': 'no-cache' },
        signal: controller.signal
      });
    } finally {
      clearTimeout(timer);
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ status: 'ERROR', error: 'WhatsApp Bot tidak aktif / tidak dapat dihubungi.' });
  }
}
