'use client';

import { useState, useEffect } from 'react';
import { Search, Plus, Edit2, Camera, Battery, Maximize, Activity, RefreshCcw, X, Save, Box, TrendingUp, CalendarDays, ChevronDown, ChevronUp, Banknote } from 'lucide-react';

type CatalogItem = {
  id: string;
  name: string;
  pricePerDay: number;
  category: string;
  stock: string;
  rentalCount: number;
  rentalPerMonth: Record<string, number>;
  revenue: number;
  revenuePerMonth: Record<string, number>;
};

export default function CatalogPage() {
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [newItem, setNewItem] = useState({ name: '', pricePerDay: '', category: 'Kamera', stock: 'Tersedia' });
  
  // Monthly breakdown expand state
  const [expandedMonthly, setExpandedMonthly] = useState<string | null>(null);

  const getMonthName = (key: string) => {
    const [year, month] = key.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${months[parseInt(month) - 1]} ${year}`;
  };

  const fetchCatalog = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/catalog');
      const data = await res.json();
      if (data.success) {
        setCatalog(data.data);
      }
    } catch (err) {
      console.error("Gagal memuat katalog", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, []);

  const getIcon = (category: string) => {
    if (category.toLowerCase().includes('kamera')) return <Camera className="w-5 h-5 text-sky-500" />;
    if (category.toLowerCase().includes('lensa')) return <Maximize className="w-5 h-5 text-sky-500" />;
    if (category.toLowerCase().includes('baterai')) return <Battery className="w-5 h-5 text-sky-500" />;
    if (category.toLowerCase().includes('audio') || category.toLowerCase().includes('mic')) return <Activity className="w-5 h-5 text-sky-500" />;
    return <Camera className="w-5 h-5 text-sky-500" />;
  };

  const filteredCatalog = catalog.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'Semua' || item.stock.toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.name || !newItem.pricePerDay) return alert("Nama dan Harga wajib diisi!");
    
    setIsSubmitting(true);
    try {
      const url = '/api/catalog';
      const method = editingItemId ? 'PUT' : 'POST';
      const bodyPayload: any = {
        name: newItem.name,
        pricePerDay: Number(newItem.pricePerDay),
        category: newItem.category,
        stock: newItem.stock
      };
      if (editingItemId) bodyPayload.id = editingItemId;

      const res = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload)
      });
      const data = await res.json();
      
      if (data.success) {
        alert(`Berhasil ${editingItemId ? 'memperbarui' : 'menambahkan'} alat!`);
        setIsModalOpen(false);
        setNewItem({ name: '', pricePerDay: '', category: 'Kamera', stock: 'Tersedia' });
        setEditingItemId(null);
        fetchCatalog(); // Refresh list
      } else {
        alert("Gagal menyimpan: " + data.error);
      }
    } catch (err: any) {
      alert("Terjadi kesalahan: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
      <header className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Katalog Alat</h1>
          <p className="text-gray-500 text-sm mt-1">Data ditarik secara dinamis dari Google Sheets Anda.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Cari alat, ID, kategori..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-sky-500 focus:bg-white transition-colors"
            />
          </div>
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-sky-500"
          >
            <option value="Semua">Semua Status</option>
            <option value="Tersedia">Tersedia</option>
            <option value="Disewa">Disewa</option>
            <option value="Book">Book</option>
            <option value="Maintenance">Maintenance</option>
          </select>
          <div className="flex gap-2">
            <button onClick={fetchCatalog} className="p-2 bg-gray-50 text-gray-600 hover:text-sky-600 border border-gray-200 rounded-lg transition-colors">
               <RefreshCcw className={`w-5 h-5 ${isLoading ? 'animate-spin text-sky-600' : ''}`} />
            </button>
            <button onClick={() => { setEditingItemId(null); setNewItem({ name: '', pricePerDay: '', category: 'Kamera', stock: 'Tersedia' }); setIsModalOpen(true); }} className="flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm">
              <Plus className="w-4 h-4" /> Tambah Alat
            </button>
          </div>
        </div>
      </header>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-500">
          <RefreshCcw className="w-8 h-8 animate-spin text-sky-500 mb-4" />
          <p>Memuat Katalog dari Google Sheets...</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-sm font-semibold text-gray-600 uppercase tracking-wider">
                  <th className="px-6 py-4">Item ID</th>
                  <th className="px-6 py-4">Nama Barang</th>
                  <th className="px-6 py-4">Kategori</th>
                  <th className="px-6 py-4 text-right">Harga / Hari</th>
                  <th className="px-6 py-4 text-center" title="Akumulasi jumlah hari alat ini disewa">Total Hari Sewa</th>
                  <th className="px-6 py-4 text-right">Pendapatan</th>
                  <th className="px-6 py-4 text-center">Status</th>
                  <th className="px-6 py-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredCatalog.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-10 text-center text-gray-400">
                      Tidak ada alat yang ditemukan.
                    </td>
                  </tr>
                ) : (
                  filteredCatalog.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50/50 transition-colors group">
                      <td className="px-6 py-4">
                        <span className="text-sm font-medium text-gray-500">{item.id}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{item.name}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-sky-50 rounded-md">
                            {getIcon(item.category)}
                          </div>
                          <span className="text-sm text-gray-600">{item.category}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm font-semibold text-sky-700">Rp {item.pricePerDay.toLocaleString('id-ID')}</span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="relative inline-block">
                          <button 
                            onClick={() => setExpandedMonthly(expandedMonthly === item.id ? null : item.id)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                              item.rentalCount > 0 
                                ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 cursor-pointer' 
                                : 'bg-gray-50 text-gray-400'
                            }`}
                            disabled={item.rentalCount === 0}
                          >
                            <TrendingUp className="w-3.5 h-3.5" />
                            {item.rentalCount}x
                            {item.rentalCount > 0 && (
                              expandedMonthly === item.id 
                                ? <ChevronUp className="w-3 h-3" /> 
                                : <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                          {expandedMonthly === item.id && Object.keys(item.rentalPerMonth).length > 0 && (
                            <div className="absolute z-20 top-full mt-1 left-1/2 -translate-x-1/2 bg-white border border-gray-200 rounded-lg shadow-lg p-3 min-w-[240px] animate-in fade-in slide-in-from-top-2 duration-200">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 mb-2 pb-2 border-b border-gray-100">
                                <CalendarDays className="w-3.5 h-3.5" />
                                Rekap Per Bulan
                              </div>
                              <div className="space-y-1.5">
                                {Object.entries(item.rentalPerMonth)
                                  .sort(([a], [b]) => b.localeCompare(a))
                                  .map(([monthKey, count]) => (
                                    <div key={monthKey} className="flex justify-between items-center text-xs">
                                      <span className="text-gray-600">{getMonthName(monthKey)}</span>
                                      <div className="flex gap-2">
                                        <span className="font-medium text-amber-700">{count}x</span>
                                        <span className="font-semibold text-emerald-700">Rp {(item.revenuePerMonth[monthKey] || 0).toLocaleString('id-ID')}</span>
                                      </div>
                                    </div>
                                  ))
                                }
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm font-bold text-emerald-600">Rp {item.revenue.toLocaleString('id-ID')}</span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium 
                          ${item.stock.toLowerCase() === 'tersedia' ? 'bg-green-50 text-green-700' : 
                            item.stock.toLowerCase() === 'disewa' ? 'bg-blue-50 text-blue-700' :
                            item.stock.toLowerCase() === 'book' ? 'bg-purple-50 text-purple-700' :
                            'bg-red-50 text-red-700'}`}>
                          <Box className="w-3.5 h-3.5" />
                          {item.stock}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button 
                          onClick={() => {
                            setEditingItemId(item.id);
                            setNewItem({
                              name: item.name,
                              pricePerDay: item.pricePerDay.toString(),
                              category: item.category,
                              stock: item.stock
                            });
                            setIsModalOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors" title="Edit Alat"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Tambah Alat */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="text-lg font-semibold text-gray-900">{editingItemId ? 'Edit Alat' : 'Tambah Alat ke Katalog'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-100 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleAddItem} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Alat</label>
                <input 
                  type="text" 
                  required
                  value={newItem.name} 
                  onChange={(e) => setNewItem({...newItem, name: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none text-gray-900 text-sm"
                  placeholder="Contoh: Sony A7III Body Only"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Harga / Hari (Rp)</label>
                  <input 
                    type="number" 
                    required
                    min="0"
                    value={newItem.pricePerDay} 
                    onChange={(e) => setNewItem({...newItem, pricePerDay: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none text-gray-900 text-sm"
                    placeholder="Contoh: 150000"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status Ketersediaan</label>
                  <select 
                    value={newItem.stock} 
                    onChange={(e) => setNewItem({...newItem, stock: e.target.value})}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none text-gray-900 text-sm bg-white"
                  >
                    <option value="Tersedia">Tersedia</option>
                    <option value="Disewa">Disewa</option>
                    <option value="Book">Book</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                <select 
                  value={newItem.category} 
                  onChange={(e) => setNewItem({...newItem, category: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none text-gray-900 text-sm bg-white"
                >
                  <option value="Kamera">Kamera</option>
                  <option value="Lensa">Lensa</option>
                  <option value="Baterai">Baterai / Power</option>
                  <option value="Audio / Mic">Audio / Mic</option>
                  <option value="Lighting">Lighting</option>
                  <option value="Aksesoris">Aksesoris Lainnya</option>
                </select>
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors text-sm"
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-sky-600 text-white rounded-lg hover:bg-sky-700 disabled:opacity-70 font-medium transition-colors text-sm shadow-sm"
                >
                  {isSubmitting ? (
                    <><RefreshCcw className="w-4 h-4 animate-spin" /> Menyimpan...</>
                  ) : (
                    <><Save className="w-4 h-4" /> Simpan ke Spreadsheet</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
