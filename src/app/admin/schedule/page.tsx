'use client';

import { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Search, RefreshCcw, Plus, Calendar, Edit2, Trash2, CheckCircle, FileText, Send } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import TripInvoiceGenerator, { TripInvoiceRef, TripInvoiceData } from '@/components/TripInvoiceGenerator';

export default function SchedulePage() {
  const router = useRouter();
  const [currentDate, setCurrentDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  
  const [scheduleData, setScheduleData] = useState<any[]>([]);
  const [tripsData, setTripsData] = useState<any[]>([]);
  const [tourBookings, setTourBookings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState<any>(null);
  
  const [tripForm, setTripForm] = useState({ agen: '', whatsapp: '08', keterangan: '', mulai: '', selesai: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const invoiceRef = useRef<TripInvoiceRef>(null);

  const fetchScheduleAndTrips = async () => {
    setIsLoading(true);
    try {
      const [schRes, tripRes] = await Promise.all([
        fetch('/api/schedule'),
        fetch('/api/trip')
      ]);
      const schData = await schRes.json();
      const tripData = await tripRes.json();
      
      if (schData.success) {
        setScheduleData(schData.data);
        setTourBookings(schData.tourBookings ?? []);
      }
      if (tripData.success) setTripsData(tripData.data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchScheduleAndTrips();
  }, []);

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const daysInMonth = getDaysInMonth(currentDate.getFullYear(), currentDate.getMonth());
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));

  const handleAddTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/trip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tripForm)
      });
      const data = await res.json();
      if (data.success) {
        Swal.fire('Berhasil', 'Trip ditambahkan', 'success');
        setShowAddModal(false);
        setTripForm({ agen: '', whatsapp: '08', keterangan: '', mulai: '', selesai: '' });
        fetchScheduleAndTrips();
      } else {
        throw new Error(data.error);
      }
    } catch (e: any) {
      Swal.fire('Error', e.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditTrip = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/trip', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rowIndex: selectedTrip.rowIndex,
          ...tripForm,
          status: selectedTrip.status
        })
      });
      const data = await res.json();
      if (data.success) {
        Swal.fire('Berhasil', 'Trip diperbarui', 'success');
        setShowDetailModal(false);
        fetchScheduleAndTrips();
      } else {
        throw new Error(data.error);
      }
    } catch (e: any) {
      Swal.fire('Error', e.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTrip = async () => {
    if (!confirm('Hapus trip ini?')) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/trip?rowIndex=${selectedTrip.rowIndex}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        Swal.fire('Terhapus', '', 'success');
        setShowDetailModal(false);
        fetchScheduleAndTrips();
      }
    } catch (e: any) {
      Swal.fire('Error', e.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSelesaiTrip = async () => {
    const { value: formValues } = await Swal.fire({
      title: 'Penyelesaian Trip',
      html: `
        <div class="space-y-4 text-left p-2">
          <div>
            <label class="block text-sm font-medium mb-1">Nominal Pendapatan Trip (Rp)</label>
            <input id="swal-nominal" type="number" class="w-full border p-2 rounded" placeholder="Contoh: 500000" />
          </div>
          <div>
            <label class="block text-sm font-medium mb-1">Metode Pembayaran</label>
            <select id="swal-metode" class="w-full border p-2 rounded">
              <option value="Cash">Cash</option>
              <option value="Transfer">Transfer</option>
              <option value="QRIS">QRIS</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium mb-1">Upload Bukti Transfer / QRIS (Opsional)</label>
            <input id="swal-bukti" type="file" accept="image/jpeg,image/png,image/webp" class="w-full border p-2 rounded text-sm" />
          </div>
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'Selesaikan Trip',
      cancelButtonText: 'Batal',
      preConfirm: () => {
        const nominal = (document.getElementById('swal-nominal') as HTMLInputElement).value;
        const metode = (document.getElementById('swal-metode') as HTMLSelectElement).value;
        const buktiInput = document.getElementById('swal-bukti') as HTMLInputElement;
        
        if (!nominal) {
          Swal.showValidationMessage('Nominal pendapatan harus diisi');
          return false;
        }
        
        return { nominal, metode, buktiFile: buktiInput.files ? buktiInput.files[0] : null };
      }
    });

    if (formValues) {
      setIsSubmitting(true);
      Swal.fire({ title: 'Memproses...', text: 'Menyimpan data keuangan dan menyelesaikan trip', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
      
      try {
        let proofUrl = '';
        if (formValues.buktiFile) {
          const formData = new FormData();
          formData.append('file', formValues.buktiFile);
          const uploadRes = await fetch('/api/upload', {
            method: 'POST',
            body: formData
          });
          const uploadData = await uploadRes.json();
          // Berhenti sebelum mencatat apa pun, supaya trip tidak selesai tanpa bukti yang dipilih admin.
          if (!uploadData.success) throw new Error('Bukti transfer belum tersimpan. ' + (uploadData.error || 'Coba lagi.'));
          proofUrl = uploadData.url;
        }

        // Post to Finance
        const financeRes = await fetch('/api/finance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: selectedTrip.id,
            customerName: selectedTrip.agen,
            type: 'Trip',
            paymentMethod: formValues.metode,
            amount: Number(formValues.nominal),
            proofUrl
          })
        });
        const financeData = await financeRes.json();
        if (!financeData.success) throw new Error('Gagal mencatat ke data keuangan: ' + financeData.error);

        // Update Trip Status
        const res = await fetch('/api/trip', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rowIndex: selectedTrip.rowIndex,
            agen: selectedTrip.agen,
            whatsapp: selectedTrip.whatsapp,
            keterangan: selectedTrip.keterangan,
            mulai: selectedTrip.mulai,
            selesai: selectedTrip.selesai,
            status: 'Selesai'
          })
        });
        const data = await res.json();
        if (data.success) {
          Swal.fire('Selesai', 'Trip berhasil diselesaikan dan dicatat di keuangan', 'success');
          setShowDetailModal(false);
          fetchScheduleAndTrips();
        } else {
          throw new Error(data.error);
        }
      } catch (e: any) {
        Swal.fire('Error', e.message, 'error');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleKirimInvoice = async () => {
    const { value: nominal } = await Swal.fire({
      title: 'Kirim Invoice',
      input: 'number',
      inputLabel: 'Masukkan Nominal Tagihan (Rp)',
      inputPlaceholder: 'Contoh: 500000',
      showCancelButton: true,
      inputValidator: (value) => {
        if (!value || isNaN(Number(value))) {
          return 'Mohon masukkan angka yang valid!';
        }
      }
    });

    if (nominal) {
      setIsSubmitting(true);
      Swal.fire({ title: 'Memproses PDF & WhatsApp...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
      try {
        const invData: TripInvoiceData = {
          id: selectedTrip.id,
          agen: selectedTrip.agen,
          keterangan: selectedTrip.keterangan,
          mulai: selectedTrip.mulai,
          selesai: selectedTrip.selesai,
          nominal: Number(nominal),
          phone: selectedTrip.whatsapp
        };
        await invoiceRef.current?.generateAndSend(invData, false).then((result) => {
          if (result && !result.waSent) {
            Swal.fire('Gagal Kirim WA', (result.waError || 'Invoice sudah diunduh, namun gagal dikirim ke WhatsApp.') + '\n\nAnda bisa mengirim ulang dari menu Jadwal.', 'warning');
          } else {
            Swal.fire('Berhasil', 'Invoice telah dikirim ke WhatsApp agen', 'success');
          }
        });
      } catch (e: any) {
        Swal.fire('Error', e.message, 'error');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const openTripDetail = (trip: any) => {
    setSelectedTrip(trip);
    setTripForm({ agen: trip.agen, whatsapp: trip.whatsapp, keterangan: trip.keterangan, mulai: trip.mulai, selesai: trip.selesai });
    setShowDetailModal(true);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <header className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Jadwal</h1>
          <p className="text-gray-500 text-sm mt-1">Pantau ketersediaan alat dan trip agen.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <button 
            onClick={() => { setTripForm({ agen: '', whatsapp: '08', keterangan: '', mulai: '', selesai: '' }); setShowAddModal(true); }}
            className="flex items-center gap-2 bg-[#0284c7] hover:bg-[#0369a1] text-white px-4 py-2 rounded-lg text-sm font-medium transition"
          >
            <Plus className="w-4 h-4" />
            Tambah Trip
          </button>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Cari alat..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 text-sm w-full sm:w-64 bg-gray-50"
            />
          </div>
          
          <div className="flex items-center gap-4 bg-gray-50 p-1.5 rounded-lg border border-gray-200">
          <button onClick={prevMonth} className="p-2 hover:bg-white rounded shadow-sm text-gray-600 transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="font-semibold text-gray-800 min-w-[140px] text-center">
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </div>
          <button onClick={nextMonth} className="p-2 hover:bg-white rounded shadow-sm text-gray-600 transition-colors">
            <ChevronRight className="w-5 h-5" />
          </button>
          </div>
        </div>
      </header>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center h-64 text-gray-400 text-sm bg-white rounded-xl border border-gray-200">
          <RefreshCcw className="w-6 h-6 animate-spin text-sky-500 mb-2" />
          <p>Memuat jadwal...</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
          <div className="min-w-[1000px]">
            {/* Header / Dates */}
            <div className="flex bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
              <div className="w-64 flex-shrink-0 p-4 font-semibold text-gray-700 border-r border-gray-200 bg-gray-50">
                Item / Alat
              </div>
              <div className="flex-1 flex">
                {daysArray.map(day => {
                  const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
                  const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                  return (
                    <div key={day} className={`flex-1 min-w-[40px] p-2 text-center text-sm border-r border-gray-100 ${isWeekend ? 'bg-gray-100/50' : ''}`}>
                      <span className="block text-[10px] text-gray-400 uppercase mb-0.5">
                        {date.toLocaleDateString('id-ID', { weekday: 'short' })}
                      </span>
                      <span className={`font-semibold ${isWeekend ? 'text-gray-600' : 'text-gray-800'}`}>
                        {day}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Rows */}
            <div className="divide-y divide-gray-100">
              {/* TRIPS ROW */}
              <div className="flex bg-[#f0f9ff] hover:bg-[#e0f2fe] transition-colors group border-b-2 border-sky-100">
                <div className="w-64 flex-shrink-0 p-4 border-r border-sky-100 flex flex-col justify-center relative">
                  <div className="text-sm font-bold text-[#0284c7] flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Trip Agen
                  </div>
                  <div className="text-xs text-sky-600 mt-1">Kegiatan Eksternal</div>
                </div>
                
                <div className="flex-1 relative flex">
                  {/* Background Grid */}
                  {daysArray.map(day => {
                    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
                    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                    return (
                      <div key={day} className={`flex-1 border-r border-sky-50 min-w-[40px] h-20 ${isWeekend ? 'bg-sky-50/30' : ''}`}></div>
                    );
                  })}
                  
                  {/* Trip Bookings */}
                  {tripsData.map((trip: any, idx: number) => {
                    const bStart = new Date(trip.mulai);
                    const bEnd = new Date(trip.selesai);
                    bStart.setHours(0,0,0,0);
                    bEnd.setHours(0,0,0,0);
                    
                    const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
                    const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), daysInMonth);
                    
                    if (bEnd < monthStart || bStart > monthEnd) return null;

                    const displayStartDay = bStart < monthStart ? 1 : bStart.getDate();
                    const displayEndDay = bEnd > monthEnd ? daysInMonth : bEnd.getDate();
                    
                    const totalDays = daysArray.length;
                    const leftPercent = ((displayStartDay - 1) / totalDays) * 100;
                    const widthPercent = ((displayEndDay - displayStartDay + 1) / totalDays) * 100;
                    
                    // Stagger vertical position if multiple trips overlap (simplified logic: alternate top/bottom)
                    const topPos = idx % 2 === 0 ? 'top-2' : 'bottom-2';
                    
                    return (
                      <div 
                        key={`${trip.id}-${idx}`}
                        onClick={() => openTripDetail(trip)}
                        className={`absolute ${topPos} h-7 ${trip.status === 'Selesai' ? 'bg-[#22c55e] hover:bg-[#16a34a]' : 'bg-[#0ea5e9] hover:bg-[#0284c7]'} rounded border border-white flex items-center px-2 text-xs shadow-md cursor-pointer transition-colors overflow-hidden z-20`}
                        style={{
                          left: `${leftPercent}%`,
                          width: `calc(${widthPercent}% - 4px)`,
                          marginLeft: '2px'
                        }}
                        title={`${trip.agen} | ${trip.keterangan}`}
                      >
                        <span className="truncate font-bold text-white">
                          {trip.agen} - {trip.keterangan}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* WEBSITE TOUR BOOKINGS ROW */}
              <div className="flex bg-amber-50/40 hover:bg-amber-50/70 transition-colors group border-b-2 border-gray-100">
                <div className="w-64 flex-shrink-0 p-4 border-r border-gray-200 flex flex-col justify-center">
                  <div className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-amber-600" />
                    Pesanan Trip
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-[11px] text-gray-500">
                    <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400"></span>Belum lunas</span>
                    <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span>Lunas</span>
                  </div>
                </div>

                <div className="flex-1 relative flex">
                  {daysArray.map(day => {
                    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
                    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                    return (
                      <div key={day} className={`flex-1 border-r border-gray-100 min-w-[40px] h-20 ${isWeekend ? 'bg-gray-50/50' : ''}`}></div>
                    );
                  })}

                  {tourBookings.map((tb: any, idx: number) => {
                    if (!tb.date || tb.date.length < 10) return null;
                    const bDate = new Date(`${tb.date}T00:00:00`);
                    const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
                    const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), daysInMonth);
                    if (bDate < monthStart || bDate > monthEnd) return null;

                    const totalDays = daysArray.length;
                    const leftPercent = ((bDate.getDate() - 1) / totalDays) * 100;
                    const widthPercent = (1 / totalDays) * 100;
                    const topPos = idx % 2 === 0 ? 'top-2' : 'bottom-2';
                    const isPaid = tb.status === 'paid';

                    return (
                      <div
                        key={`${tb.code}-${idx}`}
                        onClick={() => router.push('/admin/trip-bookings')}
                        className={`absolute ${topPos} h-7 ${isPaid ? 'bg-emerald-500 hover:bg-emerald-600 text-white' : 'bg-amber-400 hover:bg-amber-500 text-gray-900'} rounded border border-white flex items-center px-2 text-xs shadow-md cursor-pointer transition-colors overflow-hidden z-20`}
                        style={{
                          left: `${leftPercent}%`,
                          width: `calc(${widthPercent}% - 4px)`,
                          marginLeft: '2px',
                        }}
                        title={`${tb.code} · ${tb.name} · ${tb.packageName} (${tb.pax} orang) · ${isPaid ? 'Lunas' : 'Belum lunas'}`}
                      >
                        <span className="truncate font-bold">
                          {tb.name} · {tb.packageName}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* REGULAR EQUIPMENT ROWS */}
              {scheduleData
                .filter(item => 
                  item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                  item.id.toLowerCase().includes(searchTerm.toLowerCase())
                )
                .map((item, itemIdx) => (
                <div key={`${item.id}-${itemIdx}`} className="flex hover:bg-gray-50/50 transition-colors group">
                  <div className="w-64 flex-shrink-0 p-4 border-r border-gray-200 bg-white flex flex-col justify-center">
                    <div className="text-sm font-semibold text-gray-800">{item.name}</div>
                    <div className="text-xs text-gray-500">{item.id}</div>
                  </div>
                  
                  <div className="flex-1 relative flex bg-white">
                    {/* Background Grid */}
                    {daysArray.map(day => {
                      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
                      const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                      return (
                        <div key={day} className={`flex-1 border-r border-gray-100 min-w-[40px] h-full ${isWeekend ? 'bg-gray-50/50' : ''}`}></div>
                      );
                    })}
                    
                    {/* Bookings */}
                    {item.bookings.map((booking: any, bookingIdx: number) => {
                      const bStart = new Date(booking.start);
                      const bEnd = new Date(booking.end);
                      bStart.setHours(0,0,0,0);
                      bEnd.setHours(0,0,0,0);
                      
                      const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
                      const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), daysInMonth);
                      
                      if (bEnd < monthStart || bStart > monthEnd) return null;

                      const displayStartDay = bStart < monthStart ? 1 : bStart.getDate();
                      const displayEndDay = bEnd > monthEnd ? daysInMonth : bEnd.getDate();
                      
                      const totalDays = daysArray.length;
                      const leftPercent = ((displayStartDay - 1) / totalDays) * 100;
                      const widthPercent = ((displayEndDay - displayStartDay + 1) / totalDays) * 100;
                      
                      const isBooking = booking.status === 'Book';
                      const bgClass = isBooking ? 'bg-indigo-500 hover:bg-indigo-600 border-indigo-600' : 'bg-amber-500 hover:bg-amber-600 border-amber-600';
                      
                      return (
                        <div 
                          key={`${booking.id}-${bookingIdx}`}
                          onClick={() => router.push(`/admin/active-rentals?orderId=${booking.id}`)}
                          className={`absolute top-1/2 -translate-y-1/2 h-8 ${bgClass} rounded border flex items-center px-2 text-xs shadow-sm cursor-pointer transition-colors overflow-hidden z-10`}
                          style={{
                            left: `${leftPercent}%`,
                            width: `calc(${widthPercent}% - 4px)`,
                            marginLeft: '2px'
                          }}
                          title={`${booking.customer} (${booking.id}) | ${booking.start} s/d ${booking.end} | Status: ${booking.status}`}
                        >
                          <span className="truncate font-medium text-white">
                            {booking.customer}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            
          </div>
        </div>
        </div>
      )}

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-xl font-bold mb-4">Tambah Jadwal Trip</h2>
            <form onSubmit={handleAddTrip} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Nama Agen</label>
                <input required type="text" value={tripForm.agen} onChange={e => setTripForm({...tripForm, agen: e.target.value})} className="w-full border p-2 rounded" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">No WhatsApp Agen (Opsional)</label>
                <input type="tel" value={tripForm.whatsapp} onChange={e => setTripForm({...tripForm, whatsapp: e.target.value})} className="w-full border p-2 rounded" placeholder="08..." />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Keterangan Trip</label>
                <textarea required value={tripForm.keterangan} onChange={e => setTripForm({...tripForm, keterangan: e.target.value})} className="w-full border p-2 rounded" rows={2} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Tanggal Mulai</label>
                  <input required type="date" value={tripForm.mulai} onChange={e => setTripForm({...tripForm, mulai: e.target.value})} className="w-full border p-2 rounded" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Tanggal Selesai</label>
                  <input required type="date" value={tripForm.selesai} onChange={e => setTripForm({...tripForm, selesai: e.target.value})} className="w-full border p-2 rounded" />
                </div>
              </div>
              <div className="flex gap-2 justify-end mt-6">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border rounded text-gray-600">Batal</button>
                <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-sky-600 text-white rounded hover:bg-sky-700">{isSubmitting ? 'Menyimpan...' : 'Simpan Trip'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail/Edit Modal */}
      {showDetailModal && selectedTrip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-xl font-bold mb-4 text-[#0284c7]">Detail Trip: {selectedTrip.id}</h2>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-500">Nama Agen</label>
                <input required type="text" value={tripForm.agen} onChange={e => setTripForm({...tripForm, agen: e.target.value})} className="w-full border-b py-1 outline-none font-medium" disabled={selectedTrip.status === 'Selesai'} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500">No WhatsApp</label>
                <input type="text" value={tripForm.whatsapp} onChange={e => setTripForm({...tripForm, whatsapp: e.target.value})} className="w-full border-b py-1 outline-none font-medium" disabled={selectedTrip.status === 'Selesai'} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500">Keterangan</label>
                <textarea required value={tripForm.keterangan} onChange={e => setTripForm({...tripForm, keterangan: e.target.value})} className="w-full border-b py-1 outline-none font-medium resize-none" rows={2} disabled={selectedTrip.status === 'Selesai'} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-500">Mulai</label>
                  <input required type="date" value={tripForm.mulai} onChange={e => setTripForm({...tripForm, mulai: e.target.value})} className="w-full border-b py-1 outline-none font-medium text-sm" disabled={selectedTrip.status === 'Selesai'} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500">Selesai</label>
                  <input required type="date" value={tripForm.selesai} onChange={e => setTripForm({...tripForm, selesai: e.target.value})} className="w-full border-b py-1 outline-none font-medium text-sm" disabled={selectedTrip.status === 'Selesai'} />
                </div>
              </div>
            </div>
            
            <div className="flex flex-col gap-3">
              {selectedTrip.status === 'Selesai' ? (
                <button onClick={handleKirimInvoice} disabled={isSubmitting || !tripForm.whatsapp} className="flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white py-2.5 rounded-lg font-bold shadow-sm disabled:opacity-50">
                  <Send className="w-4 h-4" /> Kirim Nota Selesai Trip
                </button>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <button onClick={handleEditTrip} disabled={isSubmitting} className="flex items-center justify-center gap-2 bg-blue-50 text-blue-600 border border-blue-200 hover:bg-blue-100 py-2 rounded-lg font-medium">
                      <Edit2 className="w-4 h-4" /> Edit Data
                    </button>
                    <button onClick={handleDeleteTrip} disabled={isSubmitting} className="flex items-center justify-center gap-2 bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 py-2 rounded-lg font-medium">
                      <Trash2 className="w-4 h-4" /> Hapus
                    </button>
                  </div>
                  <button onClick={handleKirimInvoice} disabled={isSubmitting || !tripForm.whatsapp} className="flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white py-2.5 rounded-lg font-bold shadow-sm disabled:opacity-50">
                    <Send className="w-4 h-4" /> Kirim Invoice & Nota WA
                  </button>
                  <button onClick={handleSelesaiTrip} disabled={isSubmitting} className="flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-700 text-white py-2.5 rounded-lg font-bold shadow-sm mt-2">
                    <CheckCircle className="w-5 h-5" /> Trip Selesai
                  </button>
                </>
              )}
              <button onClick={() => setShowDetailModal(false)} className="text-gray-500 text-sm mt-2 hover:underline">Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden Generator */}
      <TripInvoiceGenerator ref={invoiceRef} />
    </div>
  );
}
