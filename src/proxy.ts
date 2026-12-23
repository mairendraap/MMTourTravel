import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { ADMIN_COOKIE, isValidSession } from '@/lib/admin-session';

// Halaman dashboard admin yang boleh dibuka tanpa login.
// /admin/sign dibuka pelanggan di HP-nya sendiri untuk tanda tangan.
const PUBLIC_ADMIN_PATHS = ['/admin/login', '/admin/sign'];

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const loggedIn = isValidSession(request.cookies.get(ADMIN_COOKIE)?.value);
  const isPublic = PUBLIC_ADMIN_PATHS.includes(path);

  // Dashboard butuh login. Landing (di luar /admin) tetap terbuka untuk umum.
  if (!isPublic && !loggedIn) {
    return NextResponse.redirect(new URL('/admin/login', request.url));
  }

  // Sudah login tapi membuka halaman login: langsung ke dashboard.
  if (path === '/admin/login' && loggedIn) {
    return NextResponse.redirect(new URL('/admin', request.url));
  }

  return NextResponse.next();
}

// Proxy hanya berjalan untuk halaman dashboard. API dijaga di tiap handler (denyUnlessAdmin). API, landing, dan file statis tidak lewat sini.
export const config = {
  matcher: ['/admin', '/admin/:path*'],
};
