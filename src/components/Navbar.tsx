'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, X, Home, PlusSquare, List, Globe, Calendar, Box, MessageCircle, RefreshCcw, CheckCircle, Smartphone, Link as LinkIcon, Unlink, Ticket } from 'lucide-react';
import { useState, useEffect } from 'react';
import Image from 'next/image';

const navItems = [
  { name: 'Dashboard', href: '/admin', icon: <Home className="w-5 h-5" /> },
  { name: 'Pesanan Baru', href: '/admin/new-order', icon: <PlusSquare className="w-5 h-5" /> },
  { name: 'Katalog', href: '/admin/catalog', icon: <Box className="w-5 h-5" /> },
  { name: 'Logs', href: '/admin/active-rentals', icon: <List className="w-5 h-5" /> },
  { name: 'Jadwal', href: '/admin/schedule', icon: <Calendar className="w-5 h-5" /> },
  { name: 'Pesanan Trip', href: '/admin/trip-bookings', icon: <Ticket className="w-5 h-5" /> },
  { name: 'Isi Website', href: '/admin/website', icon: <Globe className="w-5 h-5" /> },
  { name: 'Rekap Keuangan', href: '/admin/finance', icon: <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg> },
];

export default function Navbar() {
  const pathname = usePathname();
  // Halaman login dan tanda tangan pelanggan tidak memakai menu.
  if (pathname === '/admin/login' || pathname === '/admin/sign') return null;
  return <NavbarMenu pathname={pathname} />;
}

function NavbarMenu({ pathname }: { pathname: string }) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Global Actions State
  const [waStatus, setWaStatus] = useState<'DISCONNECTED'|'QR'|'CONNECTED'|'ERROR'>('ERROR');
  const [waQrUrl, setWaQrUrl] = useState<string | null>(null);
  const [showWaModal, setShowWaModal] = useState(false);

  // Sync Device State
  const [syncSession, setSyncSession] = useState<string | null>(null);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [syncQrUrl, setSyncQrUrl] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('mmtourandtravel_sync_session');
    if (saved) setSyncSession(saved);
  }, []);

  const openSyncModal = async () => {
    setShowSyncModal(true);
    let session = syncSession;
    if (!session) {
      session = 'sync-' + Math.random().toString(36).substring(2, 12);
      localStorage.setItem('mmtourandtravel_sync_session', session);
      setSyncSession(session);
    }
    
    try {
      const QRCode = (await import('qrcode')).default;
      const url = `${window.location.origin}/admin/companion?s=${session}`;
      const qrDataUrl = await QRCode.toDataURL(url, { width: 250, margin: 1, color: { dark: '#0284c7', light: '#ffffff' } });
      setSyncQrUrl(qrDataUrl);
    } catch (e) {
      console.error('Failed to generate QR', e);
      // Fallback
      setSyncQrUrl(`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(`${window.location.origin}/admin/companion?s=${session}`)}`);
    }
  };

  const disconnectSync = () => {
    localStorage.removeItem('mmtourandtravel_sync_session');
    setSyncSession(null);
    setSyncQrUrl(null);
  };

  // Device Sync Polling (Global actions like SCAN_INVOICE)
  useEffect(() => {
    const syncSession = localStorage.getItem('mmtourandtravel_sync_session');
    if (!syncSession) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/sync?session=${syncSession}`);
        const result = await res.json();
        
        if (result.success && result.data) {
          const { action, payload } = result.data;
          
          if (action === 'SCAN_INVOICE' && payload) {
            // Clear the action so it doesn't trigger again
            await fetch('/api/sync', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ session: syncSession, clear: true })
            });
            
            // Dispatch event or redirect
            if (window.location.pathname !== '/admin') {
              // Save to localStorage for page load pickup
              localStorage.setItem('mmtourandtravel_pending_scan', payload);
              window.location.href = '/admin';
            } else {
              // Dispatch event for active page immediately
              window.dispatchEvent(new CustomEvent('MMTOURANDTRAVEL_OPEN_ORDER', { detail: payload }));
            }
          }
        }
      } catch (err) {}
    }, 1500);

    return () => clearInterval(interval);
  }, []);

  // Polling for WA Bot Status
  useEffect(() => {
    const fetchWaStatus = async () => {
      try {
        const res = await fetch(`/api/wa/status?t=${Date.now()}`);
        if (res.ok) {
          const data = await res.json();
          setWaStatus(data.status);
          setWaQrUrl(data.qrUrl);
        } else {
          setWaStatus('ERROR');
        }
      } catch (err) {
        setWaStatus('ERROR');
      }
    };
    fetchWaStatus();
    const interval = setInterval(fetchWaStatus, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <>
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            {/* Logo placeholder - using image tag for user's logo */}
            <Link href="/admin" className="flex-shrink-0 flex items-center gap-2">
              <img src="/logo.png" alt="MM Tour and Travel Logo" className="h-14 w-auto object-contain fallback-text" onError={(e) => {
                e.currentTarget.style.display = 'none';
                e.currentTarget.nextElementSibling?.classList.remove('hidden');
              }} />
              <span className="hidden font-bold text-xl text-sky-600 tracking-tight">MM TOUR AND TRAVEL</span>
            </Link>
            
            {/* Desktop Menu */}
            <div className="hidden xl:ml-6 xl:flex xl:space-x-1">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`inline-flex items-center px-2.5 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? 'text-sky-600 border-b-2 border-sky-600'
                        : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50 rounded-md'
                    }`}
                  >
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Global Actions */}
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setShowWaModal(true)}
                className={`p-2 rounded-lg font-medium transition-colors shadow-sm flex items-center justify-center gap-1 border ${
                  waStatus === 'CONNECTED' ? 'bg-green-500 text-white border-green-600 hover:bg-green-600' :
                  waStatus === 'QR' ? 'bg-amber-500 text-white border-amber-600 hover:bg-amber-600' :
                  'bg-gray-100 text-gray-400 border-gray-200 hover:bg-gray-200'
                }`}
                title={waStatus === 'CONNECTED' ? 'WA Terhubung' : waStatus === 'QR' ? 'Scan WA' : 'WA Offline'}
              >
                <MessageCircle className="w-5 h-5" />
                {waStatus === 'QR' && (
                  <span className="relative flex h-2 w-2 -ml-1 -mt-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
                  </span>
                )}
              </button>
              
              {/* Sync Device Button */}
              <button 
                onClick={openSyncModal}
                className={`p-2 rounded-lg font-medium transition-colors shadow-sm flex items-center justify-center border ${
                  syncSession ? 'bg-blue-500 text-white border-blue-600 hover:bg-blue-600' : 'bg-gray-100 text-gray-400 border-gray-200 hover:bg-gray-200'
                }`}
                title="Hubungkan HP"
              >
                <Smartphone className="w-5 h-5" />
              </button>
            </div>

            <div className="hidden xl:flex items-center gap-3 border-l pl-4 border-gray-200">
              <button 
                onClick={async () => {
                  await fetch('/api/auth/logout', { method: 'POST' });
                  window.location.href = '/admin/login';
                }}
                className="text-xs font-medium px-2.5 py-1.5 bg-gray-100 hover:bg-red-50 text-gray-600 hover:text-red-600 border border-gray-200 hover:border-red-200 rounded-md transition-colors"
                title="Keluar"
              >
                Logout
              </button>
            </div>

            {/* Mobile menu button */}
            <div className="flex items-center xl:hidden ml-4">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none"
              >
                {mobileMenuOpen ? <X className="block h-6 w-6" /> : <Menu className="block h-6 w-6" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="xl:hidden border-b border-gray-200 bg-white">
          <div className="pt-2 pb-3 space-y-1">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block pl-3 pr-4 py-2 border-l-4 text-base font-medium ${
                    isActive
                      ? 'bg-sky-50 border-sky-500 text-sky-700'
                      : 'border-transparent text-gray-500 hover:bg-gray-50 hover:border-gray-300 hover:text-gray-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {item.icon}
                    {item.name}
                  </div>
                </Link>
              );
            })}
            <button
              onClick={async () => {
                await fetch('/api/auth/logout', { method: 'POST' });
                window.location.href = '/admin/login';
              }}
              className="w-full text-left block pl-3 pr-4 py-2 border-l-4 border-transparent text-base font-medium text-red-500 hover:bg-red-50 hover:border-red-500"
            >
              <div className="flex items-center gap-3">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
                Logout
              </div>
            </button>
          </div>
        </div>
      )}
    </nav>
      
      {/* Global Modals rendered outside of nav content to avoid z-index issues */}
      {/* WhatsApp Scanner Modal */}
      {showWaModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col">
            <div className="p-4 border-b flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-green-600" />
                WhatsApp
              </h3>
              <button onClick={() => setShowWaModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors p-1 hover:bg-gray-200 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 flex flex-col items-center text-center">
              {waStatus === 'CONNECTED' ? (
                <>
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-4">
                    <CheckCircle className="w-10 h-10 text-green-600" />
                  </div>
                  <h4 className="text-lg font-bold text-gray-900 mb-2">WhatsApp Terhubung!</h4>
                  <p className="text-sm text-gray-500 mb-6">Sistem bot WA lokal MM Tour and Travel berjalan dengan lancar. PDF Nota dan Pesan akan otomatis terkirim.</p>
                  
                  <button 
                    onClick={async () => {
                      await fetch(`/api/wa/logout`, { method: 'POST' });
                      setWaStatus('DISCONNECTED');
                    }}
                    className="px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 transition-colors font-medium text-sm"
                  >
                    Putuskan Koneksi (Logout)
                  </button>
                </>
              ) : waStatus === 'QR' && waQrUrl ? (
                <>
                  <h4 className="text-xl font-bold text-gray-900 mb-4">Tautkan Perangkat</h4>
                  <div className="bg-white border-2 border-gray-100 p-2 rounded-xl shadow-sm relative w-[250px] h-[250px]">
                    <Image src={waQrUrl} alt="QR Code" fill className="object-contain rounded-lg" unoptimized />
                  </div>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                    <RefreshCcw className="w-10 h-10 text-gray-400 animate-spin" />
                  </div>
                  <h4 className="text-lg font-bold text-gray-900 mb-2">Server WA Offline / Memuat...</h4>
                  <p className="text-sm text-gray-500">Pastikan <code>wa-server.js</code> sedang berjalan di terminal Anda melalui perintah <code>npm run dev</code>.</p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sync Device Scanner Modal */}
      {showSyncModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col">
            <div className="p-4 border-b flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-sky-600" />
                MM Tour and Travel Remote
              </h3>
              <button onClick={() => setShowSyncModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors p-1 hover:bg-gray-200 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 flex flex-col items-center text-center">
              <h4 className="text-xl font-bold text-gray-900 mb-2">Hubungkan HP Anda</h4>
              <p className="text-sm text-gray-500 mb-6 px-4">Scan QR Code ini dengan kamera HP Anda untuk menjadikan HP sebagai kamera dan scanner nirkabel.</p>
              
              {syncQrUrl ? (
                <div className="bg-white border-2 border-sky-100 p-3 rounded-2xl shadow-sm relative w-[250px] h-[250px] mb-6">
                  <Image src={syncQrUrl} alt="QR Code Sync" fill className="object-contain rounded-xl" unoptimized />
                </div>
              ) : (
                <div className="w-[250px] h-[250px] bg-gray-100 rounded-2xl flex items-center justify-center mb-6">
                  <RefreshCcw className="w-8 h-8 text-gray-400 animate-spin" />
                </div>
              )}

              <div className="flex gap-3 w-full">
                {syncSession && (
                  <button onClick={disconnectSync} className="flex-1 px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 transition-colors font-medium text-sm flex items-center justify-center gap-2">
                    <Unlink className="w-4 h-4" /> Putuskan
                  </button>
                )}
                <button onClick={() => setShowSyncModal(false)} className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-200 transition-colors font-medium text-sm">
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
