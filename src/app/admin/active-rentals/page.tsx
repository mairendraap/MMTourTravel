'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, Clock, RefreshCcw, CheckCircle, AlertCircle, ArrowUpDown, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import Swal from 'sweetalert2';
import OrderActionModal from '@/components/OrderActionModal';

// Helper: parse a date string into a timestamp (ms). Handles dates without time component by treating them as end of day.
const parseTargetTime = (dateStr: string): number => {
  if (!dateStr) return 0;
  let target = new Date(dateStr).getTime();
  // If the string lacks a time, assume end of day
  if (!dateStr.includes(':')) {
    if (dateStr.includes('-')) {
      // ISO date
      target = new Date(dateStr + 'T23:59:00').getTime();
    } else {
      // Space separated date
      target = new Date(dateStr + ' 23:59:00').getTime();
    }
  }
  // Fallback: replace 'T' with space if original parse failed
  if (isNaN(target)) {
    target = new Date(dateStr.replace('T', ' ')).getTime();
  }
  return isNaN(target) ? 0 : target;
};

export default function ActiveRentalsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest'|'oldest'|'due'>('newest');
  
  useEffect(() => {
    const saved = localStorage.getItem('activeRentalsSortOrder');
    if (saved === 'newest' || saved === 'oldest' || saved === 'due') {
      setSortOrder(saved);
    }
  }, []);
  
  useEffect(() => {
    localStorage.setItem('activeRentalsSortOrder', sortOrder);
  }, [sortOrder]);
  
  const [rentals, setRentals] = useState<any[]>([]);
  const [trips, setTrips] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'alat' | 'trip'>('alat');
  
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [now, setNow] = useState(new Date());

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [dashRes, tripRes] = await Promise.all([
        fetch('/api/dashboard'),
        fetch('/api/trip')
      ]);
      const result = await dashRes.json();
      const tripResult = await tripRes.json();
      
      if (result.success) {
        const activeOnly = result.data.recentActivity.filter((act: any) => act.status !== 'Selesai');
        setRentals(activeOnly);
      } else {
        throw new Error(result.error);
      }
      
      if (tripResult.success) {
        setTrips(tripResult.data);
      }
    } catch (err: any) {
      setError(err.message || 'Gagal mengambil data dari server');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderIdParam = params.get('orderId');
    if (orderIdParam && !isLoading && !selectedOrder) {
      const order = rentals.find(r => r.id === orderIdParam);
      if (order) {
        setSelectedOrder(order);
        window.history.replaceState(null, '', window.location.pathname);
      } else {
        Swal.fire('Tidak Valid', `QR Code tidak valid atau pesanan ${orderIdParam} sudah selesai.`, 'error');
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
  }, [rentals, selectedOrder, isLoading]);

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
      return { text: `Terlambat ${hours > 0 ? `${hours}j ` : ''}${mins}m`, status: 'overdue', targetDateStr: targetDateStr.replace('T', ' ') };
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

  const getComputedStatus = (rental: any) => {
    if (rental.status === 'Selesai (Belum Lunas)') return 'unpaid_return';
    const countdown = formatCountdown(rental.endDate);
    if (countdown.status === 'overdue') return 'late';
    if (rental.status && rental.status.toLowerCase().includes('disewa')) return 'picked_up';
    if (rental.scheduleStatus === 'Book' || (rental.status && rental.status.toLowerCase() === 'book')) return 'waiting';
    return 'picked_up';
  };

  const filteredRentals = rentals.filter(r => 
    r.customer.toLowerCase().includes(searchTerm.toLowerCase()) || 
    r.id.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const filteredTrips = trips.filter(t => 
    t.agen.toLowerCase().includes(searchTerm.toLowerCase()) || 
    t.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusStyle = (status: string) => {
    switch(status) {
      case 'picked_up': return 'bg-sky-50 border-sky-200';
      case 'late': return 'bg-red-50 border-red-200';
      case 'waiting': return 'bg-amber-50 border-amber-200';
      case 'trip': return 'bg-indigo-50 border-indigo-200';
      case 'unpaid_return': return 'bg-purple-50 border-purple-200';
      default: return 'bg-gray-50 border-gray-200';
    }
  };

  const columns = activeTab === 'alat' ? [
    { id: 'waiting', title: 'Menunggu Diambil', icon: <Clock className="w-5 h-5 text-amber-500" /> },
    { id: 'picked_up', title: 'Sedang Disewa', icon: <CheckCircle className="w-5 h-5 text-sky-500" /> },
    { id: 'late', title: 'Terlambat', icon: <AlertCircle className="w-5 h-5 text-red-500" /> },
    { id: 'unpaid_return', title: 'Belum Lunas (Kembali)', icon: <AlertTriangle className="w-5 h-5 text-purple-500" /> },
  ] : [
    { id: 'trip_aktif', title: 'Trip Aktif', icon: <Clock className="w-5 h-5 text-indigo-500" /> },
    { id: 'trip_selesai', title: 'Trip Selesai', icon: <CheckCircle className="w-5 h-5 text-green-500" /> },
  ];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
      <header className="flex flex-col md:flex-row flex-wrap justify-between md:items-center bg-white p-6 rounded-xl border border-gray-200 shadow-sm gap-4">
        <div>
          <div className="flex items-center gap-3">
             <Link href="/admin" className="text-sm font-medium text-gray-500 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg transition-colors">
              &larr; Kembali
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">Logs (Alat Keluar)</h1>
          </div>
          <p className="text-gray-500 text-sm mt-2">Pantau status penyewaan dan trip agen.</p>
        </div>
        <div className="relative flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-4">
          <button onClick={fetchDashboardData} className="p-2.5 text-gray-500 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors border border-gray-200 shadow-sm disabled:opacity-50 flex items-center justify-center gap-2">
            <RefreshCcw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="sm:hidden font-medium">Refresh Data</span>
          </button>
          <div className="relative flex-1">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Cari Pesanan/Agen..."
              className="pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 w-full sm:w-64 text-sm shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="relative shrink-0">
            <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as any)}
              className="w-full sm:w-48 pl-9 pr-10 py-2.5 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 appearance-none text-gray-700 font-medium cursor-pointer shadow-sm"
            >
              <option value="newest">Urut: Terbaru</option>
              <option value="oldest">Urut: Terlama</option>
              <option value="due">Urut: Waktu Terdekat</option>
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
            </div>
          </div>
        </div>
        
        {/* Tab Switcher */}
        <div className="flex bg-gray-100 p-1 rounded-lg w-full sm:w-auto">
          <button 
            onClick={() => setActiveTab('alat')} 
            className={`flex-1 sm:px-6 py-2 rounded-md font-medium text-sm transition-all ${activeTab === 'alat' ? 'bg-white text-sky-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Sewa Alat
          </button>
          <button 
            onClick={() => setActiveTab('trip')} 
            className={`flex-1 sm:px-6 py-2 rounded-md font-medium text-sm transition-all ${activeTab === 'trip' ? 'bg-white text-sky-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Trip Agen
          </button>
        </div>
      </header>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl text-sm">
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* Kanban Board */}
      <div className={`grid grid-cols-1 gap-4 items-start xl:gap-6 ${activeTab === 'alat' ? 'lg:grid-cols-4 md:grid-cols-2' : 'md:grid-cols-2'}`}>
        {columns.map(col => {
          let columnItems = [];
          if (col.id === 'trip_aktif' || col.id === 'trip_selesai') {
            columnItems = filteredTrips.filter(t => col.id === 'trip_selesai' ? t.status === 'Selesai' : t.status !== 'Selesai');
            columnItems.sort((a, b) => new Date(a.mulai).getTime() - new Date(b.mulai).getTime());
          } else {
            columnItems = filteredRentals.filter(r => getComputedStatus(r) === col.id);
            columnItems.sort((a: any, b: any) => {
              if (sortOrder === 'due') {
                if (col.id === 'waiting') return parseTargetTime(a.startDate) - parseTargetTime(b.startDate);
                return parseTargetTime(a.endDate) - parseTargetTime(b.endDate);
              }
              const idxA = rentals.findIndex(x => x.id === a.id);
              const idxB = rentals.findIndex(x => x.id === b.id);
              if (sortOrder === 'newest') return idxA - idxB;
              if (sortOrder === 'oldest') return idxB - idxA;
              return 0;
            });
          }
          return (
            <div key={col.id} className="bg-white border border-gray-200 shadow-sm rounded-xl p-4 min-h-[500px] flex flex-col">
              <div className="flex items-center gap-2 mb-4 border-b border-gray-100 pb-3">
                {col.icon}
                <h2 className="text-base font-bold text-gray-800">{col.title}</h2>
                <span className="ml-auto bg-gray-100 text-xs px-2.5 py-1 rounded-full font-bold text-gray-600">
                  {columnItems.length}
                </span>
              </div>
              
              <div className="flex-1 space-y-4">
                {columnItems.map(item => {
                  if (activeTab === 'trip') {
                    // Render Trip card
                    return (
                      <div key={item.id} className={`p-4 rounded-xl border cursor-pointer hover:shadow-md hover:scale-[1.01] transition-all relative overflow-hidden group ${item.status === 'Selesai' ? 'bg-green-50 border-green-200' : 'bg-indigo-50 border-indigo-200'}`} onClick={() => {}}>
                        <div className="flex justify-between items-start mb-2 gap-2">
                          <span className="text-xs font-extrabold px-2 py-1 rounded bg-white/60 text-gray-800 shadow-sm border border-gray-100/50">{item.id}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider border shadow-sm shrink-0 text-white ${item.status === 'Selesai' ? 'bg-green-500 border-green-600' : 'bg-indigo-500 border-indigo-600'}`}>
                            {item.status === 'Selesai' ? 'SELESAI' : 'TRIP AKTIF'}
                          </span>
                        </div>
                        <h3 className="font-bold text-gray-900 mb-1">{item.agen}</h3>
                        <div className="text-xs text-gray-600 mb-4 line-clamp-2 leading-relaxed">
                          {item.keterangan}
                        </div>
                        
                        <div className="flex flex-col gap-1 text-xs font-medium mt-auto p-2 rounded-lg border shadow-sm bg-white text-gray-700 border-gray-200">
                          <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> <span className="font-bold">Mulai: {item.mulai}</span></div>
                          <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> <span className="font-bold">Selesai: {item.selesai}</span></div>
                        </div>
                      </div>
                    );
                  }

                  // Render normal Rental card
                  const rental = item;
                  const countdown = formatCountdown(rental.endDate);
                  return (
                    <div key={rental.id} className={`p-4 rounded-xl border ${getStatusStyle(col.id)} cursor-pointer hover:shadow-md hover:scale-[1.01] transition-all relative overflow-hidden group`} onClick={() => setSelectedOrder(rental)}>
                      <div className="flex justify-between items-start mb-2 gap-2">
                        <span className="text-xs font-extrabold px-2 py-1 rounded bg-white/60 text-gray-800 shadow-sm border border-gray-100/50">{rental.id}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider border shadow-sm shrink-0
                          ${rental.paymentStatus === 'Lunas' ? 'bg-green-600 text-white border-green-700' : 
                            rental.paymentStatus === 'DP' ? 'bg-amber-400 text-black border-amber-500' : 
                            rental.paymentStatus === 'Booking' ? 'bg-sky-500 text-white border-sky-600' :
                            'bg-red-600 text-white border-red-700'}`}>
                          {rental.paymentStatus || 'Belum Lunas'}
                        </span>
                      </div>
                      <h3 className="font-bold text-gray-900 mb-1">{rental.customer}</h3>
                      <div className="text-xs text-gray-600 mb-4 line-clamp-2 leading-relaxed">
                        {rental.items}
                      </div>
                      
                      <div className={`flex items-center gap-1.5 text-xs font-medium mt-auto p-2 rounded-lg border shadow-sm
                        ${col.id === 'waiting' ? 'bg-amber-400 border-amber-500 text-black' :
                          countdown.status === 'overdue' ? 'bg-red-600 border-red-700 text-white' :
                          countdown.status === 'warning' ? 'bg-amber-400 border-amber-500 text-black' :
                          'bg-gray-50 text-gray-700 border-gray-200'
                        }`}>
                        {col.id === 'waiting' ? (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            <span className="font-bold">Ambil: {rental.startDate ? rental.startDate.replace('T', ' ') : '-'}</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            <span className="font-bold">{countdown.text}</span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
                {isLoading ? (
                  <div className="flex justify-center items-center h-32">
                    <RefreshCcw className="w-5 h-5 animate-spin text-gray-300" />
                  </div>
                ) : columnItems.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-32 text-gray-400 text-sm border-2 border-dashed border-gray-100 rounded-xl bg-gray-50/50">
                    <p>Kosong</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {selectedOrder && (
        <OrderActionModal
          selectedOrder={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onRefresh={fetchDashboardData}
        />
      )}
    </div>
  );
}
