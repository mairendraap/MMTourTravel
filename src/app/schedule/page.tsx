'use client';

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Search, RefreshCcw } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function SchedulePage() {
  const router = useRouter();
  const [currentDate, setCurrentDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  
  const [scheduleData, setScheduleData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const fetchSchedule = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/schedule');
      const data = await res.json();
      if (data.success) {
        setScheduleData(data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedule();
  }, []);

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const daysInMonth = getDaysInMonth(currentDate.getFullYear(), currentDate.getMonth());
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));

  const isBookingInDay = (booking: any, day: number) => {
    const bStart = new Date(booking.start);
    const bEnd = new Date(booking.end);
    const currentDayDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    
    // Set hours to 0 to compare dates purely
    bStart.setHours(0,0,0,0);
    bEnd.setHours(0,0,0,0);
    return currentDayDate >= bStart && currentDayDate <= bEnd;
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <header className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Jadwal Sewa & Booking</h1>
          <p className="text-gray-500 text-sm mt-1">Pantau ketersediaan alat sesuai kalender.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-4">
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
                Daftar Alat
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
              {scheduleData
                .filter(item => 
                  item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                  item.id.toLowerCase().includes(searchTerm.toLowerCase())
                )
                .map((item, itemIdx) => (
                <div key={`${item.id}-${itemIdx}`} className="flex hover:bg-sky-50/30 transition-colors group">
                  <div className="w-64 flex-shrink-0 p-4 border-r border-gray-200 bg-white group-hover:bg-sky-50/10 flex flex-col justify-center">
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
                      // Logic to calculate start and end indices within current month
                      const bStart = new Date(booking.start);
                      const bEnd = new Date(booking.end);
                      bStart.setHours(0,0,0,0);
                      bEnd.setHours(0,0,0,0);
                      
                      const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
                      const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), daysInMonth);
                      
                      if (bEnd < monthStart || bStart > monthEnd) return null; // Outside view

                      const displayStartDay = bStart < monthStart ? 1 : bStart.getDate();
                      const displayEndDay = bEnd > monthEnd ? daysInMonth : bEnd.getDate();
                      
                      const totalDays = daysArray.length;
                      const leftPercent = ((displayStartDay - 1) / totalDays) * 100;
                      const widthPercent = ((displayEndDay - displayStartDay + 1) / totalDays) * 100;
                      
                      
                      const isBooking = booking.status === 'Book';
                      const bgClass = isBooking ? 'bg-sky-500 hover:bg-sky-600 border-sky-600' : 'bg-amber-500 hover:bg-amber-600 border-amber-600';
                      
                      return (
                        <div 
                          key={`${booking.id}-${bookingIdx}`}
                          onClick={() => router.push(`/active-rentals?orderId=${booking.id}`)}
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
    </div>
  );
}
