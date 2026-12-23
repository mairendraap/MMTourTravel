import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ADMIN_HINT_COOKIE } from '@/lib/admin-hint';
import { ADMIN_COOKIE } from '@/lib/admin-session';

export async function POST() {
  try {
    const cookieStore = await cookies();
    cookieStore.delete(ADMIN_COOKIE);
    cookieStore.delete(ADMIN_HINT_COOKIE);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
