'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { name: 'Dashboard', href: '/admin' },
  { name: 'Pesanan Baru', href: '/admin/new-order' },
  { name: 'Katalog', href: '/admin/catalog' },
  { name: 'Alat Keluar', href: '/admin/active-rentals' },
  { name: 'Jadwal Sewa', href: '/admin/schedule' },
  { name: 'Rekap Keuangan', href: '/admin/finance' },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 glass border-r border-slate-800/50 flex flex-col h-screen fixed left-0 top-0">
      <div className="p-6">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent tracking-wider">
          MM TOUR AND TRAVEL
        </h1>
        <p className="text-xs text-slate-400 mt-1 uppercase tracking-widest">Management</p>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-2">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`block px-4 py-3 rounded-xl transition-all duration-300 ease-in-out ${
                isActive
                  ? 'bg-blue-600/20 text-blue-400 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1)] border border-blue-500/30'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              {item.name}
            </Link>
          );
        })}
      </nav>
      
      <div className="p-4 border-t border-slate-800/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-sm font-bold shadow-lg shadow-blue-500/20">
            AD
          </div>
          <div>
            <p className="text-sm font-medium text-white">Admin</p>
            <p className="text-xs text-slate-400">admin@mmbeaujourney.com</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
