import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ADMIN_COOKIE, isValidSession } from './admin-session';

export async function isAdmin() {
  return isValidSession((await cookies()).get(ADMIN_COOKIE)?.value);
}

/**
 * Wajib di baris pertama setiap handler API dashboard, karena proxy.ts hanya menjaga halaman /admin:
 *   const denied = await denyUnlessAdmin();
 *   if (denied) return denied;
 */
export async function denyUnlessAdmin() {
  if (await isAdmin()) return null;
  return NextResponse.json({ success: false, error: 'Silakan login dulu.' }, { status: 401 });
}
