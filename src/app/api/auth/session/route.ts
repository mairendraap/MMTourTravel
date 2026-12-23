import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

/** Landing: apakah perangkat ini sedang login sebagai admin. */
export async function GET() {
  return NextResponse.json({ admin: await isAdmin() });
}
