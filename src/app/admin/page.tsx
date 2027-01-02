'use client';

import { useEffect, useState, useRef } from 'react';
import { playBeep } from '@/utils/sound';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { RefreshCcw, CheckCircle, FileText, MessageCircle, X, Clock, Camera, Search, ArrowUpDown } from 'lucide-react';
import OrderActionModal from '@/components/OrderActionModal';
import Swal from 'sweetalert2';
import Image from 'next/image';

export default function Home() {
  const [data, setData] = useState({
    activeOrders: 0,
    pendingPickups: 0,
    pendingReturns: 0,
    pendingReturnItems: [] as any[],
    recentActivity: [] as any[]
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [now, setNow] = useState(new Date());
  const [historyTab, setHistoryTab] = useState<'active'|'completed'|'pickup'>('active');
  const [sortOrder, setSortOrder] = useState<'newest'|'oldest'|'due'>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const router = useRouter();
  
  const scannerRef = useRef<HTMLDivElement>(null);
  const isScanning = useRef(false);
  const html5QrcodeScanner = useRef<any>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const recentActivityRef = useRef(data.recentActivity);
  useEffect(() => {
    recentActivityRef.current = data.recentActivity;
  }, [data.recentActivity]);

  const processQrText = (decodedText: string) => {
    playBeep();
    setShowScanner(false);
    
    let targetId = decodedText;
    
    // Most robust method: extract the RNT- pattern directly
    const match = decodedText.match(/(RNT-[\w-]+)/);
    if (match) {
      targetId = match[1];
    } else {
      try {
        const url = new URL(decodedText);
        targetId = url.searchParams.get('orderId') || decodedText;
      } catch (e) {
        if (decodedText.includes('orderId=')) {
          targetId = decodedText.split('orderId=')[1].split('&')[0];
        }
      }
    }
    
    if (targetId) {
      const allOrders = recentActivityRef.current;
      const order = allOrders.find((o: any) => o.id === targetId);
      
      if (order) {
        setSelectedOrder(order);
      } else {
        Swal.fire('Data Tidak Ditemukan', `Pesanan dengan ID ${targetId} tidak ditemukan.`, 'error');
      }
    } else {
      Swal.fire('QR Code Tidak Valid', 'Pastikan Anda men-scan QR code dari nota MM Tour and Travel.', 'error');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      try {
        const { Html5Qrcode } = await import('html5-qrcode');
        const html5QrCode = new Html5Qrcode("reader");
        const decodedText = await html5QrCode.scanFile(file, true);
        processQrText(decodedText);
      } catch (err) {
        console.error(err);
        Swal.fire('Gagal', 'Gambar tidak terdeteksi sebagai QR Code yang valid, atau tidak terlalu jelas.', 'error');
      }
    }
  };

  useEffect(() => {
    let html5QrCode: any = null;

    if (showScanner) {
      isScanning.current = false;
      import('html5-qrcode').then(({ Html5Qrcode }) => {
        setTimeout(() => {
          // Check if it's running on HTTPS or localhost. If not, don't auto-start webcam.
          const isSecure = window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
          
          if (isSecure) {
            html5QrCode = new Html5Qrcode("reader");

            let scanReady = false;
            setTimeout(() => scanReady = true, 1500);

            html5QrCode.start(
              { facingMode: "environment" },
              { fps: 5, qrbox: { width: 250, height: 250 } },
              (decodedText: string) => {
              if (isScanning.current || !scanReady) return;
              // Ignore non-invoice QR codes (e.g. Midtrans QRIS)
              if (!decodedText.includes('RNT-') && !decodedText.includes('orderId=')) return;
              
              isScanning.current = true;
              
              // Stop camera before processing
              html5QrCode.stop().then(() => {
                html5QrCode.clear();
                processQrText(decodedText);
              }).catch(() => {
                processQrText(decodedText);
              });
            },
              (error: any) => {}
            ).catch((err: any) => console.error("Camera start failed", err));
          }
        }, 100);
      }).catch(err => console.error("Error loading scanner:", err));
    }
    
    return () => {
      if (html5QrCode) {
        try {
          if (html5QrCode.isScanning) {
            html5QrCode.stop().then(() => html5QrCode.clear()).catch(console.error);
          } else {
            html5QrCode.clear();
          }
        } catch(e) {
           // ignore
        }
      }
    };
  }, [showScanner]);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/dashboard');
      const result = await res.json();
      if (result.success) {
        setData(result.data);
      } else {
        throw new Error(result.error);
      }
    } catch (err: any) {
      if (err.message.includes('orderId dan grossAmount diperlukan')) return;
      console.error(err);
      setError(err.message || 'Gagal mengambil data dari server');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  // Handle cross-device scanning
  useEffect(() => {
    const handleOpenOrder = (e: any) => {
      if (e.detail) {
        processQrText(e.detail);
      }
    };
    
    // Check pending scans on load
    const pendingScan = localStorage.getItem('mmtourandtravel_pending_scan');
    if (pendingScan && data.recentActivity.length > 0) {
      localStorage.removeItem('mmtourandtravel_pending_scan');
      setTimeout(() => processQrText(pendingScan), 500); // Slight delay for UI to settle
    }

    window.addEventListener('MMTOURANDTRAVEL_OPEN_ORDER', handleOpenOrder);
    return () => window.removeEventListener('MMTOURANDTRAVEL_OPEN_ORDER', handleOpenOrder);
  }, [data.recentActivity]);

  const openWhatsApp = async (phone: string, orderId: string, name: string) => {
    let formattedPhone = phone.trim().replace(/\D/g, '');
    if (formattedPhone.startsWith('0')) {
      formattedPhone = '62' + formattedPhone.substring(1);
    } else if (formattedPhone.startsWith('8')) {
      formattedPhone = '62' + formattedPhone;
    }
    const defaultMsg = `Halo ${name}, kami dari MM Tour and Travel menghubungi terkait pesanan ${orderId}.`;
    const result = await Swal.fire({
      title: `Kirim WhatsApp ke ${name}`,
      input: 'textarea',
      inputValue: defaultMsg,
      inputAttributes: { rows: '4' },
      showCancelButton: true,
      confirmButtonText: 'Kirim via WA Terhubung',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#16a34a',
    });
    if (!result.isConfirmed || !result.value?.trim()) return;

    Swal.fire({ title: 'Mengirim WhatsApp...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
    try {
      const res = await fetch('/api/wa/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: formattedPhone, message: result.value.trim() }),
      });
      const resData = await res.json();
      if (!resData.success) throw new Error(resData.error || 'Gagal mengirim WhatsApp.');
      await Swal.fire({ icon: 'success', title: 'WhatsApp terkirim', timer: 2000, showConfirmButton: false });
    } catch (err: any) {
      const fallback = await Swal.fire({
        icon: 'warning',
        title: 'WA Bot belum terhubung',
        text: err?.message || 'Gagal mengirim lewat WA terhubung.',
        showCancelButton: true,
        confirmButtonText: 'Buka wa.me Manual',
        cancelButtonText: 'Tutup',
        confirmButtonColor: '#16a34a',
      });
      if (fallback.isConfirmed) {
        window.open(`https://wa.me/${formattedPhone}?text=${encodeURIComponent(result.value.trim())}`, '_blank');
      }
    }
  };

  const formatCountdown = (targetDateStr: string) => {
    if (!targetDateStr) return { text: '-', status: 'normal', targetDateStr: '-' };
    
    let target = new Date(targetDateStr).getTime();
    
    if (!targetDateStr.includes(':')) {
      if (targetDateStr.includes('-')) {
        target = new Date(targetDateStr + 'T23:59:00').getTime();
      } else {
        target = new Date(targetDateStr + ' 23:59:00').getTime();
      }
    }
    
    if (isNaN(target)) {
      target = new Date(targetDateStr.replace('T', ' ')).getTime();
      if (isNaN(target)) {
        return { text: 'Waktu Invalid', status: 'normal', targetDateStr };
      }
    }
    
    const current = now.getTime();
    const diffMs = target - current;
    
    if (diffMs < 0) {
      const diffMins = Math.floor(Math.abs(diffMs) / 60000);
      const hours = Math.floor(diffMins / 60);
      const mins = diffMins % 60;
      return { 
        text: `Terlambat ${hours > 0 ? `${hours}j ` : ''}${mins}m`, 
        status: 'overdue' 
      };
    }
    
    const diffMins = Math.floor(diffMs / 60000);
    const days = Math.floor(diffMins / (60 * 24));
    const hours = Math.floor((diffMins % (60 * 24)) / 60);
    const mins = diffMins % 60;
    
    let text = '';
    if (days > 0) text += `${days} hari `;
    if (hours > 0) text += `${hours} jam `;
    text += `${mins} mnt tersisa`;
    
    const status = diffMs <= 3 * 60 * 60 * 1000 ? 'warning' : 'normal';
    
    return { text, status, targetDateStr: targetDateStr.replace('T', ' ') };
  };

  const parseTargetTime = (targetDateStr: string) => {
    if (!targetDateStr) return Infinity;
    let target = new Date(targetDateStr).getTime();
    if (!targetDateStr.includes(':')) {
      if (targetDateStr.includes('-')) {
        target = new Date(targetDateStr + 'T23:59:00').getTime();
      } else {
        target = new Date(targetDateStr + ' 23:59:00').getTime();
      }
    }
    if (isNaN(target)) {
      target = new Date(targetDateStr.replace('T', ' ')).getTime();
      if (isNaN(target)) return Infinity;
    }
    return target;
  };

  const pendingReturnItems = data.pendingReturnItems || [];
  
  const applySort = (list: any[]) => {
    return list.sort((a: any, b: any) => {
      if (sortOrder === 'due') {
        if (historyTab === 'active') return parseTargetTime(a.endDate) - parseTargetTime(b.endDate);
        if (historyTab === 'pickup') return parseTargetTime(a.startDate) - parseTargetTime(b.startDate);
        return 0; // fallback
      }
      
      const idxA = data.recentActivity.findIndex(x => x.id === a.id);
      const idxB = data.recentActivity.findIndex(x => x.id === b.id);
      
      if (sortOrder === 'newest') return idxA - idxB;
      if (sortOrder === 'oldest') return idxB - idxA;
      return 0;
    });
  };

  const activeHistory = applySort(data.recentActivity.filter((act: any) => act.status !== 'Selesai' && act.status !== 'Menunggu' && act.status !== 'Book'));
  const pickupHistory = applySort(data.recentActivity.filter((act: any) => act.status === 'Menunggu' || act.status === 'Book'));
  const completedHistory = applySort(data.recentActivity.filter((act: any) => act.status === 'Selesai'));
  
  const displayHistory = (historyTab === 'active' ? activeHistory : (historyTab === 'pickup' ? pickupHistory : completedHistory))
    .filter((act: any) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        act.id.toLowerCase().includes(q) ||
        (act.customer && act.customer.toLowerCase().includes(q)) ||
        (act.phone && act.phone.toLowerCase().includes(q)) ||
        (act.items && act.items.toLowerCase().includes(q))
      );
    })
    .filter((act: any) => {
      if (historyTab !== 'completed' || !filterMonth) return true;
      const actMonth = act.endDate ? act.endDate.substring(0, 7) : '';
      return actMonth === filterMonth;
    });

  const availableMonths = Array.from(new Set(
    completedHistory.map((act: any) => act.endDate ? act.endDate.substring(0, 7) : '').filter(Boolean)
  )).sort((a: any, b: any) => b.localeCompare(a));

  const currentDateStr = new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
      <header className="flex flex-col sm:flex-row justify-between sm:items-center bg-white p-6 rounded-xl border border-gray-200 shadow-sm gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Ringkasan aktivitas penyewaan saat ini.</p>
          <p className="text-gray-400 text-xs mt-1 font-medium">{currentDateStr}</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={fetchDashboardData} 
            disabled={isLoading}
            className="p-2.5 text-gray-500 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors border border-gray-200 shadow-sm disabled:opacity-50"
            title="Refresh Data"
          >
            <RefreshCcw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button 
            onClick={() => setShowScanner(true)} 
            className="px-4 py-2 bg-gray-800 hover:bg-gray-900 text-white rounded-lg font-medium transition-colors shadow-sm flex items-center justify-center gap-2"
          >
            <Camera className="w-4 h-4" /> <span className="hidden sm:inline">Scan Invoice</span>
          </button>
          <Link href="/admin/new-order" className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-medium transition-colors shadow-sm flex items-center justify-center">
            + Pesanan Baru
          </Link>
        </div>
      </header>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl text-sm">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Pesanan Aktif', value: isLoading ? '...' : data.activeOrders, color: 'text-sky-600', bg: 'bg-sky-50', href: null },
          { label: 'Menunggu Diambil', value: isLoading ? '...' : data.pendingPickups, color: 'text-sky-600', bg: 'bg-sky-50', href: '/admin/active-rentals' },
          { label: 'Menunggu Pengembalian', value: isLoading ? '...' : data.pendingReturns, color: 'text-amber-600', bg: 'bg-amber-50', href: null },
        ].map((stat) => {
          const CardContent = (
            <>
              <div className={`absolute top-0 right-0 p-4 ${stat.bg} rounded-bl-xl`}>
                <svg className={`w-6 h-6 ${stat.color}`} fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
              </div>
              <p className="text-sm font-medium text-gray-500">{stat.label}</p>
              <p className={`text-3xl font-bold mt-2 text-gray-900`}>{stat.value}</p>
            </>
          );
          
          if (stat.href) {
            return (
              <Link href={stat.href} key={stat.label} className="block bg-white border border-gray-200 p-6 rounded-xl relative overflow-hidden group hover:shadow-md transition-shadow duration-300 cursor-pointer">
                {CardContent}
              </Link>
            );
          }
          
          return (
            <div key={stat.label} className="bg-white border border-gray-200 p-6 rounded-xl relative overflow-hidden group hover:shadow-md transition-shadow duration-300">
              {CardContent}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white border border-gray-200 rounded-xl p-6 min-h-[400px]">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
            <h2 className="text-lg font-semibold text-gray-900 shrink-0">Booking & Sewa</h2>
            <div className="flex flex-col sm:flex-row flex-wrap gap-2 mt-4 sm:mt-0 w-full md:w-auto items-stretch sm:items-center">
            <div className="relative flex-1 sm:flex-none">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="Cari ID, nama, HP..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:w-56 pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all bg-gray-50/50"
              />
            </div>
            
            <div className="relative w-full sm:w-auto shrink-0">
                <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as any)}
                  className="w-full sm:w-48 pl-9 pr-10 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 bg-gray-50/50 text-gray-700 font-medium cursor-pointer"
                >
                  <option value="newest">Urut: Terbaru</option>
                  <option value="oldest">Urut: Terlama</option>
                  <option value="due">Urut: Waktu Terdekat</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                </div>
            </div>

            {historyTab === 'completed' && availableMonths.length > 0 && (
              <div className="relative w-full sm:w-auto shrink-0">
                  <select
                    value={filterMonth}
                    onChange={(e) => setFilterMonth(e.target.value)}
                    className="w-full sm:w-40 pl-4 pr-10 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 bg-gray-50/50 text-gray-700 font-medium cursor-pointer"
                  >
                    <option value="">Semua Bulan</option>
                    {availableMonths.map((m: any) => {
                      const [year, month] = m.split('-');
                      const monthName = new Date(Number(year), Number(month) - 1).toLocaleString('id-ID', { month: 'long', year: 'numeric' });
                      return <option key={m} value={m}>{monthName}</option>;
                    })}
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                  </div>
              </div>
            )}
            
            <div className="flex bg-gray-100 p-1 rounded-lg w-full sm:w-auto overflow-x-auto whitespace-nowrap hide-scrollbar">
                <button 
                  onClick={() => setHistoryTab('active')} 
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${historyTab === 'active' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Aktif
                </button>
                <button 
                  onClick={() => setHistoryTab('pickup')} 
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${historyTab === 'pickup' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Belum Diambil
                </button>
                <button 
                  onClick={() => setHistoryTab('completed')} 
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${historyTab === 'completed' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Riwayat
                </button>
              </div>
            </div>
          </div>
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-400 text-sm">
              <RefreshCcw className="w-6 h-6 animate-spin text-sky-500 mb-2" />
              <p>Memuat data dari Google Sheets...</p>
            </div>
          ) : displayHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-400 text-sm">
              <p>Tidak ada aktivitas di tab ini.</p>
            </div>
          ) : (
            <div className="space-y-4 mt-2">
              {displayHistory.map((act, idx) => {
                const countdown = formatCountdown(act.endDate);
                return (
                  <div key={idx} className={`flex flex-col sm:flex-row justify-between sm:items-center p-4 border-[1.5px] rounded-lg transition-colors gap-4 
                    ${act.status === 'Selesai' ? 'border-gray-200 bg-gray-50/50 hover:bg-gray-100/50 opacity-90' :
                      countdown.status === 'overdue' ? 'border-red-400 bg-red-50/50 hover:bg-red-50' : 
                      countdown.status === 'warning' ? 'border-yellow-400 bg-yellow-50/50 hover:bg-yellow-50' : 
                      'border-gray-100 hover:bg-gray-50'}`}>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-bold text-gray-900 text-base">{act.id}</p>
                        <span className={`inline-block px-2.5 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider shadow-sm border ${act.status === 'Selesai' ? 'bg-green-600 text-white border-green-700' : (act.status === 'Sedang Disewa' || act.status === 'Sedang Dipinjam') ? 'bg-sky-600 text-white border-sky-700' : (act.scheduleStatus === 'Book' || act.status === 'Book') ? 'bg-amber-400 text-black border-amber-500' : 'bg-gray-600 text-white border-gray-700'}`}>
                          {(act.scheduleStatus === 'Book' || act.status === 'Book') ? 'Menunggu Diambil' : act.status}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-gray-600 mb-2">{act.customer}</p>
                      
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 mb-2">
                        <p className="text-sm text-gray-500 line-clamp-1 max-w-[400px]" title={act.items}>{act.items}</p>
                        
                        {act.status !== 'Selesai' && historyTab !== 'pickup' ? (
                          <div className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium w-max shadow-sm border 
                            ${countdown.status === 'overdue' ? 'border-red-700 bg-red-600 text-white' : 
                              countdown.status === 'warning' ? 'border-amber-500 bg-amber-400 text-black' : 
                              'bg-white text-gray-500 border-gray-200'}`}>
                            <Clock className={`w-3.5 h-3.5 ${countdown.status === 'overdue' ? 'text-white' : countdown.status === 'warning' ? 'text-black' : 'text-gray-400'}`} />
                            <span className="font-bold">{countdown.text}</span>
                          </div>
                        ) : historyTab === 'pickup' ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium w-max shadow-sm border bg-sky-50 text-sky-700 border-sky-200">
                            <Clock className="w-3.5 h-3.5 text-sky-600" />
                            <span className="font-bold">Jadwal Ambil: {new Date(act.startDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace('.', ':')}</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium w-max shadow-sm border bg-green-600 text-white border-green-700">
                            <CheckCircle className="w-3.5 h-3.5 text-white" />
                            <span className="font-bold">Dikembalikan: {countdown.targetDateStr}</span>
                          </div>
                        )}
                      </div>
                      {act.status !== 'Selesai' && historyTab !== 'pickup' && (
                        <p className="text-[10px] text-gray-400 font-medium tracking-wide">BATAS KEMBALI: {countdown.targetDateStr}</p>
                      )}
                    </div>
                    
                    <div className="flex flex-col items-start sm:items-end gap-2 shrink-0 self-start sm:self-center">
                      <span className={`inline-block px-2.5 py-0.5 text-[10px] font-bold rounded uppercase tracking-wider border shadow-sm
                        ${act.paymentStatus === 'Lunas' ? 'bg-green-600 text-white border-green-700' : 
                          act.paymentStatus === 'DP' ? 'bg-amber-400 text-black border-amber-500' : 
                          act.paymentStatus === 'Booking' ? 'bg-sky-500 text-white border-sky-600' :
                          'bg-red-600 text-white border-red-700'}`}>
                        {act.paymentStatus || 'Belum Lunas'}
                      </span>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => openWhatsApp(act.phone, act.id, act.customer)}
                          className="p-2 text-green-600 hover:bg-green-50 border border-green-200 rounded-lg transition-colors flex items-center justify-center shadow-sm"
                          title="Hubungi WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => setSelectedOrder(act)}
                          className="p-2 text-sky-600 hover:bg-sky-50 border border-sky-200 rounded-lg transition-colors flex items-center justify-center shadow-sm"
                          title="Lihat Detail"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        
        <div className="bg-white border border-gray-200 rounded-xl p-6 min-h-[400px] flex flex-col">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Pengembalian Hari Ini</h2>
          {isLoading ? (
            <div className="flex flex-col items-center justify-center flex-1 text-gray-400 text-sm">
              <RefreshCcw className="w-5 h-5 animate-spin text-amber-500 mb-2" />
            </div>
          ) : pendingReturnItems.length > 0 ? (
            <div className="space-y-3 flex-1 overflow-y-auto pr-1">
              {pendingReturnItems.map((act, idx) => (
                <div key={idx} className="p-4 bg-amber-50 border border-amber-100 rounded-lg flex flex-col gap-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-bold text-amber-900">{act.id}</p>
                      <p className="text-sm font-medium text-amber-800">{act.customer}</p>
                    </div>
                    <button 
                      onClick={() => setSelectedOrder(act)} 
                      className="flex items-center gap-1 text-sm bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg shadow-sm font-medium transition-colors"
                    >
                      <CheckCircle className="w-4 h-4" /> Selesaikan
                    </button>
                  </div>
                  <p className="text-xs text-amber-700 line-clamp-2">{act.items}</p>
                </div>
              ))}
            </div>
          ) : (
             <div className="flex flex-col items-center justify-center flex-1 text-gray-400 text-sm">
              <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="w-8 h-8 text-gray-300" />
              </div>
              <p>Tidak ada antrean.</p>
            </div>
          )}
        </div>
      </div>

      {selectedOrder && (
        <OrderActionModal 
          selectedOrder={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onRefresh={fetchDashboardData}
        />
      )}

      {/* QR SCANNER MODAL */}
      {showScanner && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Camera className="w-5 h-5 text-sky-600" />
                Scan QR Invoice
              </h2>
              <button onClick={() => setShowScanner(false)} className="text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-100 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6">
              <div id="reader" className="w-full rounded-xl overflow-hidden bg-black aspect-square max-h-[400px] flex items-center justify-center">
                {/* Fallback UI if camera doesn't start */}
                <div className="text-gray-400 text-sm text-center p-4">
                  <Camera className="w-12 h-12 mx-auto mb-2 opacity-20" />
                  Kamera menyala... <br/>(Jika layar tetap hitam, gunakan tombol di bawah)
                </div>
              </div>
              
              <div className="mt-4 flex flex-col items-center justify-center gap-3">
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-3 bg-sky-50 text-sky-700 border border-sky-200 rounded-xl font-medium hover:bg-sky-100 transition-colors shadow-sm flex items-center justify-center gap-2"
                >
                  <Camera className="w-5 h-5" />
                  Buka Kamera / Upload Foto QR
                </button>
                <p className="text-center text-xs text-gray-400">
                  Browser HP memblokir kamera otomatis karena alasan keamanan. Klik tombol di atas untuk memotret QR secara manual.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
