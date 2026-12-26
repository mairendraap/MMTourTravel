'use client';

import { useState, useEffect, useRef } from 'react';
import { Wallet, TrendingUp, CreditCard, Banknote, RefreshCcw, Search, Filter, Info, X, FileText } from 'lucide-react';
import FinanceReportGenerator, { FinanceReportRef, FinanceReportData } from '@/components/FinanceReportGenerator';

type Transaction = {
  date: string;
  time: string;
  orderId: string;
  customerName: string;
  type: string;
  paymentMethod: string;
  amount: number;
  proofUrl: string | null;
};

/** Trip agen dari menu Jadwal ("Trip") dan pesanan paket wisata dari website ("Pelunasan Trip"). */
const isTripIncome = (trx: { type: string }) => /trip/i.test(trx.type);

export default function FinancePage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMethod, setFilterMethod] = useState('Semua');
  const [filterMonth, setFilterMonth] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const reportRef = useRef<FinanceReportRef>(null);

  const availableMonths = Array.from(new Set(
    transactions.map(t => t.date ? t.date.substring(0, 7) : '').filter(Boolean)
  )).sort((a, b) => b.localeCompare(a));

  const filteredData = transactions.filter(t => {
    const matchSearch = t.customerName.toLowerCase().includes(searchTerm.toLowerCase()) || t.orderId.toLowerCase().includes(searchTerm.toLowerCase());
    const matchMethod = filterMethod === 'Semua' || String(t.paymentMethod).startsWith(filterMethod);
    const matchMonth = filterMonth === '' || t.date.substring(0, 7) === filterMonth;
    return matchSearch && matchMethod && matchMonth;
  });

  const totalIncome = filteredData.reduce((acc, curr) => acc + curr.amount, 0);
  const sewaAlatIncome = filteredData.filter(t => !isTripIncome(t)).reduce((acc, curr) => acc + curr.amount, 0);
  const tripIncome = filteredData.filter(isTripIncome).reduce((acc, curr) => acc + curr.amount, 0);
  
  const cashIncome = filteredData.filter(t => t.paymentMethod === 'Cash').reduce((acc, curr) => acc + curr.amount, 0);
  const transferIncome = filteredData.filter(t => t.paymentMethod === 'Transfer').reduce((acc, curr) => acc + curr.amount, 0);
  const qrisIncome = filteredData.filter(t => t.paymentMethod === 'QRIS').reduce((acc, curr) => acc + curr.amount, 0);

  const handlePrintRekap = async () => {
    setIsPrinting(true);
    try {
      const reportData: FinanceReportData = {
        transactions: filteredData,
        totalIncome,
        sewaAlatIncome,
        tripIncome,
        cashIncome,
        transferIncome,
        qrisIncome,
        printDate: new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })
      };
      await reportRef.current?.generatePDF(reportData);
    } catch (e) {
      console.error(e);
    } finally {
      setIsPrinting(false);
    }
  };

  const fetchFinance = async () => {
    setIsLoading(true);
    try {
      const [res, dashRes] = await Promise.all([
        fetch('/api/finance'),
        fetch('/api/dashboard')
      ]);
      const result = await res.json();
      const dashResult = await dashRes.json();
      if (result.success) {
        setTransactions(result.data);
      }
      if (dashResult.success) {
        setOrders(dashResult.data.recentActivity);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFinance();
  }, []);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
      <header className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Rekap Keuangan</h1>
          <p className="text-gray-500 text-sm mt-1">Laporan arus kas masuk dari seluruh transaksi penyewaan.</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handlePrintRekap} disabled={isPrinting} className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-emerald-700 transition-colors shadow-sm disabled:opacity-50">
            <FileText className={`w-4 h-4 ${isPrinting ? 'animate-pulse' : ''}`} />
            {isPrinting ? 'Mencetak...' : 'Cetak Rekap (PDF)'}
          </button>
          <button onClick={fetchFinance} disabled={isLoading} className="flex items-center gap-2 bg-sky-50 text-sky-700 px-4 py-2 rounded-lg font-medium hover:bg-sky-100 transition-colors">
            <RefreshCcw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </header>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10"><Wallet className="w-16 h-16" /></div>
          <div>
            <p className="text-sm font-medium text-gray-500">Total Keseluruhan</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">Rp {totalIncome.toLocaleString('id-ID')}</h3>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100 text-xs text-sky-600 font-medium flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> Sewa Alat + Trip
          </div>
        </div>
        
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start mb-2">
            <p className="text-sm font-medium text-gray-500">Pendapatan Sewa Alat</p>
            <div className="bg-emerald-100 p-2 rounded-lg text-emerald-600"><Banknote className="w-5 h-5" /></div>
          </div>
          <h3 className="text-xl font-bold text-gray-900">Rp {sewaAlatIncome.toLocaleString('id-ID')}</h3>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start mb-2">
            <p className="text-sm font-medium text-gray-500">Pendapatan Trip</p>
            <div className="bg-blue-100 p-2 rounded-lg text-blue-600"><CreditCard className="w-5 h-5" /></div>
          </div>
          <h3 className="text-xl font-bold text-gray-900">Rp {tripIncome.toLocaleString('id-ID')}</h3>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[500px]">
        <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row gap-3 justify-between items-center shrink-0">
          <h2 className="font-semibold text-gray-900">Riwayat Transaksi</h2>
          <div className="flex gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text" 
                placeholder="Cari transaksi..." 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 bg-white"
              />
            </div>
            <div className="relative">
              <Filter className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <select 
                value={filterMethod} 
                onChange={e => setFilterMethod(e.target.value)} 
                className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-sky-500 bg-white cursor-pointer"
              >
                <option value="Semua">Semua Metode</option>
                <option value="Cash">Cash</option>
                <option value="Transfer">Transfer</option>
                <option value="QRIS">QRIS</option>
              </select>
            </div>
            {availableMonths.length > 0 && (
              <div className="relative">
                <select 
                  value={filterMonth} 
                  onChange={e => setFilterMonth(e.target.value)} 
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-sky-500 bg-white cursor-pointer"
                >
                  <option value="">Semua Bulan</option>
                  {availableMonths.map((m: any) => {
                    const [year, month] = m.split('-');
                    const monthName = new Date(Number(year), Number(month) - 1).toLocaleString('id-ID', { month: 'long', year: 'numeric' });
                    return <option key={m} value={m}>{monthName}</option>;
                  })}
                </select>
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-gray-50 border-b border-gray-100 sticky top-0 z-10">
              <tr>
                <th className="px-6 py-3 font-semibold text-gray-600">Tanggal</th>
                <th className="px-6 py-3 font-semibold text-gray-600">Order ID</th>
                <th className="px-6 py-3 font-semibold text-gray-600">Pelanggan</th>
                <th className="px-6 py-3 font-semibold text-gray-600">Jenis</th>
                <th className="px-6 py-3 font-semibold text-gray-600">Info Pembayaran</th>
                <th className="px-6 py-3 font-semibold text-gray-600 text-right">Nominal Masuk</th>
                <th className="px-6 py-3 font-semibold text-gray-600 text-center">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">Memuat data keuangan...</td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-500">Tidak ada transaksi ditemukan.</td>
                </tr>
              ) : (
                filteredData.map((trx, idx) => (
                  <tr key={idx} className="hover:bg-sky-50/30 transition-colors">
                    <td className="px-6 py-3">
                      <div className="text-gray-900 font-medium">{trx.date}</div>
                      <div className="text-xs text-gray-500">{trx.time}</div>
                    </td>
                    <td className="px-6 py-3 font-medium text-sky-600">{trx.orderId}</td>
                    <td className="px-6 py-3 text-gray-900">{trx.customerName}</td>
                    <td className="px-6 py-3">
                      <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${trx.type === 'DP' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {trx.type}
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex flex-col gap-1 items-start">
                        <span className={`px-2 py-0.5 border text-xs font-semibold rounded uppercase inline-block ${trx.paymentMethod === 'Cash' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : trx.paymentMethod === 'Transfer' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-purple-50 text-purple-700 border-purple-200'}`}>
                          {trx.paymentMethod}
                        </span>
                        {trx.proofUrl && (
                          <a href={trx.proofUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] text-sky-600 hover:text-sky-800 underline font-medium">
                            Lihat Bukti
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-3 font-bold text-gray-900 text-right">
                      Rp {trx.amount.toLocaleString('id-ID')}
                    </td>
                    <td className="px-6 py-3 text-center">
                      <button 
                        onClick={() => setSelectedOrderId(trx.orderId)}
                        className="bg-sky-50 text-sky-600 hover:bg-sky-100 p-2 rounded-lg transition-colors inline-flex items-center justify-center"
                        title="Lihat Track Record Pembayaran"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Track Record Modal */}
      {selectedOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            {(() => {
              const selectedTrx = transactions.filter(t => t.orderId === selectedOrderId);
              const totalPaid = selectedTrx.reduce((sum, t) => sum + t.amount, 0);
              const customerName = selectedTrx[0]?.customerName || '-';
              
              const orderDetails = orders.find(o => o.id === selectedOrderId);
              const isTrip = selectedTrx.some(isTripIncome);
              const originalTotal = isTrip ? totalPaid : (orderDetails ? Number(orderDetails.total || 0) : 0);
              const currentStatus = isTrip ? 'Trip' : (orderDetails ? `${orderDetails.status} (${orderDetails.paymentStatus})` : '-');
              
              return (
                <>
                  <div className="px-6 py-4 border-b border-gray-100 flex flex-col gap-4 bg-gray-50/50 shrink-0">
                    <div className="flex items-center justify-between w-full">
                      <div>
                        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                          <Info className="w-5 h-5 text-sky-600 shrink-0" />
                          Track Record: {selectedOrderId}
                        </h2>
                        <p className="text-sm text-gray-500 ml-7">{customerName}</p>
                      </div>
                      <button onClick={() => setSelectedOrderId(null)} className="text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-100 transition-colors self-start">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-white rounded-xl border border-gray-200 shadow-sm">
                        <div className="flex flex-col">
                           <span className="text-xs text-gray-500 font-medium mb-1">Total Sewa</span>
                           <span className="text-sm font-bold text-gray-900">Rp {originalTotal.toLocaleString('id-ID')}</span>
                        </div>
                        <div className="flex flex-col sm:border-l sm:border-gray-100 sm:pl-4">
                           <span className="text-xs text-gray-500 font-medium mb-1">Sudah Dibayar</span>
                           <span className="text-sm font-bold text-emerald-600">Rp {totalPaid.toLocaleString('id-ID')}</span>
                        </div>
                        <div className="flex flex-col sm:border-l sm:border-gray-100 sm:pl-4">
                           <span className="text-xs text-gray-500 font-medium mb-1">Status Pesanan</span>
                           <span className="text-xs font-bold text-sky-600 bg-sky-50 px-2 py-1 rounded-md self-start">{currentStatus}</span>
                        </div>
                    </div>
                  </div>
                  
                  <div className="p-6 overflow-y-auto bg-gray-50/30">
                    <div className="relative border-l-2 border-sky-100 ml-4 space-y-8 pb-4">
                      {selectedTrx
                        .sort((a, b) => new Date(`${a.date} ${a.time}`).getTime() - new Date(`${b.date} ${b.time}`).getTime())
                        .map((trx, idx) => (
                    <div key={idx} className="relative pl-6">
                      <div className="absolute w-4 h-4 bg-sky-500 rounded-full -left-[9px] top-1 border-4 border-white shadow-sm"></div>
                      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-bold text-gray-900">{trx.type}</span>
                            <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${trx.paymentMethod === 'Cash' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : trx.paymentMethod === 'Transfer' ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-purple-50 text-purple-700 border border-purple-200'}`}>
                              {trx.paymentMethod}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500">{trx.date} • {trx.time}</p>
                          {trx.proofUrl && trx.proofUrl !== 'Tidak Ada' && (
                            <a href={trx.proofUrl} target="_blank" rel="noreferrer" className="inline-block mt-2 text-xs font-semibold text-sky-600 hover:text-sky-800 underline bg-sky-50 px-2 py-1 rounded">
                              Lihat Bukti Transfer
                            </a>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-gray-500">Nominal</p>
                          <p className="text-lg font-black text-gray-900">Rp {trx.amount.toLocaleString('id-ID')}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Hidden PDF Generator */}
      <FinanceReportGenerator ref={reportRef} />
    </div>
  );
}


