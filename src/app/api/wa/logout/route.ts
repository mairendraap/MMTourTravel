import { NextResponse } from 'next/server';
import { denyUnlessAdmin } from '@/lib/admin-auth';

export async function POST() {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    const res = await fetch('http://127.0.0.1:3001/logout', { method: 'POST' });
    const data = await res.json();
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
