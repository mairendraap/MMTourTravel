'use client';

import { useState, useEffect } from 'react';
import { X, Search, Plus, Trash2, Save, ShoppingCart } from 'lucide-react';
import Swal from 'sweetalert2';

interface EditOrderModalProps {
  order: any;
  onClose: () => void;
  onSuccess: () => void;
}

const getLocalISO = () => {
  const now = new Date();
  return new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
};

export default function EditOrderModal({ order, onClose, onSuccess }: EditOrderModalProps) {
  const [catalog, setCatalog] = useState<any[]>([]);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);

  // Original items (locked)
  const [originalItems, setOriginalItems] = useState<any[]>([]);
  // Added items (editable with dates)
  const [addedItems, setAddedItems] = useState<any[]>([]);
  
  const [isSaving, setIsSaving] = useState(false);

  // Added Payment Status
  const [additionalPaymentStatus, setAdditionalPaymentStatus] = useState('Belum Lunas');
  const [additionalPaymentMethod, setAdditionalPaymentMethod] = useState('Cash');
  const [additionalDpNominal, setAdditionalDpNominal] = useState(0);

  useEffect(() => {
    fetch('/api/catalog').then(r => r.json()).then(d => { if (d.success) setCatalog(d.data) });
    
    // Parse items
    try {
      const parsed = JSON.parse(order.itemsJson || '[]');
      setOriginalItems(parsed);
    } catch (e) {
      console.error(e);
    }
  }, [order]);

  const addCatalogItem = (cat: any) => {
    const existing = addedItems.find(i => i.catalogId === cat.id);
    if (existing) {
      setAddedItems(addedItems.map(i => i.catalogId === cat.id ? { ...i, qty: i.qty + 1 } : i));
    } else {
      setAddedItems([...addedItems, { 
        id: Math.random().toString(), 
        catalogId: cat.id, 
        name: cat.name, 
        pricePerDay: cat.pricePerDay, 
        qty: 1, 
        isCustom: false,
        startDate: getLocalISO(),
        endDate: getLocalISO(),
        isAdded: true
      }]);
    }
    setIsCatalogOpen(false);
  };

  const calculateDays = (start: string, end: string) => {
    if (!start || !end) return 1;
    const s = new Date(start);
    const e = new Date(end);
    if (e > s) {
      return Math.max(1, Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)));
    }
    return 1;
  };

  const originalTotal = originalItems.reduce((acc, item) => acc + (Number(item.pricePerDay) * item.qty), 0) * calculateDays(order.startDate, order.endDate);
  
  const addedTotal = addedItems.reduce((acc, item) => {
    const isOneTimeFee = item.isCustom && item.isOneTimeFee;
    const days = isOneTimeFee ? 1 : calculateDays(item.startDate, item.endDate);
    return acc + (Number(item.pricePerDay) * item.qty * days);
  }, 0);

  const subTotal = originalTotal + addedTotal;
  
  // Calculate discount logic: keep percentage or nominal
  let discountAmount = 0;
  if (order.voucherCode) {
    if (Number(order.discountAmount) > 0 && originalTotal > 0) {
      const percentage = Number(order.discountAmount) / originalTotal;
      if (percentage > 0 && percentage <= 1) { 
        discountAmount = subTotal * percentage;
      } else { 
        discountAmount = Number(order.discountAmount);
      }
    }
  }
  const newGrandTotal = Math.max(0, subTotal - discountAmount);

  const alreadyPaid = (order.paymentStatus === 'Lunas' ? (originalTotal - Number(order.discountAmount)) : (order.paymentStatus === 'DP' ? Number(order.dpNominal) : 0));
  
  const sisaTagihan = Math.max(0, newGrandTotal - alreadyPaid);

  const handleSave = async () => {
    if (addedItems.length === 0) {
      return Swal.fire('Tidak ada perubahan', 'Tambahkan barang terlebih dahulu.', 'info');
    }

    setIsSaving(true);
    try {
      const allItems = [...originalItems, ...addedItems];
      
      const payload = {
        orderId: order.id,
        customerInfo: { name: order.customer },
        items: allItems,
        isEditMode: true,
        // Global dates (unchanged from original to not break backward compat)
        startDate: order.startDate,
        endDate: order.endDate,
        // Override totals
        totalPerDay: allItems.reduce((acc, item) => acc + (Number(item.pricePerDay) * item.qty), 0),
        grandTotal: newGrandTotal,
        discountAmount: discountAmount,
        // New payment transaction
        additionalPayment: (additionalPaymentStatus === 'DP' || additionalPaymentStatus === 'Lunas') ? {
          status: additionalPaymentStatus,
          method: additionalPaymentMethod,
          nominal: additionalPaymentStatus === 'Lunas' ? sisaTagihan : additionalDpNominal
        } : null
      };

      const res = await fetch('/api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      Swal.fire('Berhasil', 'Pesanan berhasil diupdate dengan tambahan barang!', 'success');
      onSuccess();
    } catch (e: any) {
      Swal.fire('Error', e.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-gray-900/50 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center shrink-0">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Edit / Update Pesanan</h2>
            <p className="text-sm text-gray-500">Order ID: {order.id}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Barang Awal */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
            <h3 className="font-semibold text-gray-800 mb-3 text-sm flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-gray-500" />
              Barang Awal (Tidak bisa diubah)
            </h3>
            <div className="space-y-2">
              {originalItems.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center text-sm py-2 border-b border-gray-100 last:border-0">
                  <span className="font-medium text-gray-700">{item.name} <span className="text-gray-400">x{item.qty}</span></span>
                  <span className="text-gray-600">Rp {(Number(item.pricePerDay) * item.qty).toLocaleString('id-ID')} / hari</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-2">*Jadwal barang awal: {order.startDate ? order.startDate.slice(0,10) : ''} s/d {order.endDate ? order.endDate.slice(0,10) : ''}</p>
          </div>

          {/* Tambahan Barang */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-bold text-gray-900">Tambahan Sewa</h3>
              <button onClick={() => setIsCatalogOpen(true)} className="bg-sky-50 hover:bg-sky-100 text-sky-700 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1 border border-sky-200">
                <Plus className="w-4 h-4" /> Tambah Barang
              </button>
            </div>
            
            {addedItems.length === 0 ? (
              <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-xl text-gray-400 text-sm">
                Belum ada barang tambahan. Klik "Tambah Barang" untuk menambah sewa.
              </div>
            ) : (
              <div className="space-y-3">
                {addedItems.map((item) => (
                  <div key={item.id} className="border border-sky-100 bg-sky-50/30 rounded-xl p-4 relative">
                    <button onClick={() => setAddedItems(addedItems.filter(i => i.id !== item.id))} className="absolute top-3 right-3 text-red-400 hover:text-red-600 bg-white p-1 rounded-md shadow-sm">
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className="font-semibold text-gray-900 mb-3 pr-8">{item.name}</div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Tgl Ambil Tambahan</label>
                        <input type="datetime-local" value={item.startDate} onChange={(e) => setAddedItems(addedItems.map(i => i.id === item.id ? {...i, startDate: e.target.value} : i))} className="w-full text-sm border border-gray-300 rounded px-2 py-1.5" />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Tgl Kembali Tambahan</label>
                        <input type="datetime-local" value={item.endDate} onChange={(e) => setAddedItems(addedItems.map(i => i.id === item.id ? {...i, endDate: e.target.value} : i))} className="w-full text-sm border border-gray-300 rounded px-2 py-1.5" />
                      </div>
                    </div>
                    
                    <div className="flex gap-4 mt-3">
                      <div className="flex-1">
                        <label className="block text-xs text-gray-500 mb-1">Harga/Hari</label>
                        <input type="number" value={item.pricePerDay} onChange={(e) => setAddedItems(addedItems.map(i => i.id === item.id ? {...i, pricePerDay: Number(e.target.value)} : i))} className="w-full text-sm border border-gray-300 rounded px-2 py-1.5" />
                      </div>
                      <div className="w-20">
                        <label className="block text-xs text-gray-500 mb-1">Qty</label>
                        <input type="number" value={item.qty} min="1" onChange={(e) => setAddedItems(addedItems.map(i => i.id === item.id ? {...i, qty: Number(e.target.value)} : i))} className="w-full text-sm border border-gray-300 rounded px-2 py-1.5 text-center" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Rincian Pembayaran */}
          {addedItems.length > 0 && (
            <div className="border-t border-gray-200 pt-6">
              <h3 className="font-bold text-gray-900 mb-4">Ringkasan Tagihan & Pembayaran Tambahan</h3>
              
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-5 mb-6">
                <div className="flex justify-between text-sm text-gray-600 mb-2">
                  <span>Subtotal Awal:</span>
                  <span>Rp {originalTotal.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600 mb-2">
                  <span>Subtotal Tambahan:</span>
                  <span>+ Rp {addedTotal.toLocaleString('id-ID')}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-sm text-green-600 mb-2">
                    <span>Diskon Merger (Voucher {order.voucherCode || ''}):</span>
                    <span>- Rp {discountAmount.toLocaleString('id-ID')}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm text-gray-600 mb-2 font-medium border-t border-blue-200 pt-2 mt-2">
                  <span>Grand Total Baru:</span>
                  <span>Rp {newGrandTotal.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between text-sm text-amber-600 mb-2">
                  <span>Sudah Dibayar Awal:</span>
                  <span>- Rp {alreadyPaid.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between font-bold text-lg text-blue-900 border-t border-blue-200 pt-3 mt-3">
                  <span>SISA TAGIHAN TAMBAHAN:</span>
                  <span>Rp {sisaTagihan.toLocaleString('id-ID')}</span>
                </div>
              </div>

              {sisaTagihan > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Status Bayar Tambahan</label>
                    <select value={additionalPaymentStatus} onChange={e => setAdditionalPaymentStatus(e.target.value)} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-gray-900">
                      <option value="Belum Lunas">Belum Bayar (Nanti)</option>
                      <option value="DP">Bayar DP</option>
                      <option value="Lunas">Lunas</option>
                    </select>
                  </div>
                  
                  {(additionalPaymentStatus === 'DP' || additionalPaymentStatus === 'Lunas') && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Metode Bayar Tambahan</label>
                      <select value={additionalPaymentMethod} onChange={e => setAdditionalPaymentMethod(e.target.value)} className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-gray-900">
                        <option value="Cash">Cash</option>
                        <option value="Transfer">Transfer</option>
                        <option value="QRIS">QRIS</option>
                      </select>
                    </div>
                  )}

                  {additionalPaymentStatus === 'DP' && (
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nominal DP Tambahan</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">Rp</span>
                        <input type="number" value={additionalDpNominal || ''} onChange={e => setAdditionalDpNominal(Number(e.target.value))} className="w-full bg-white border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-gray-900" />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-100 bg-gray-50 shrink-0 flex justify-end gap-3 rounded-b-2xl">
          <button onClick={onClose} className="px-5 py-2.5 text-gray-600 font-medium hover:bg-gray-200 rounded-lg transition-colors">Batal</button>
          <button onClick={handleSave} disabled={isSaving || addedItems.length === 0} className="px-6 py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold rounded-lg shadow-sm flex items-center gap-2 transition-colors">
            {isSaving ? 'Menyimpan...' : <><Save className="w-4 h-4" /> Simpan Perubahan</>}
          </button>
        </div>
      </div>

      {isCatalogOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-gray-900/50 p-4 animate-in fade-in">
          <div className="bg-white rounded-xl w-full max-w-md shadow-xl flex flex-col max-h-[80vh]">
            <div className="p-4 border-b flex justify-between items-center">
              <h3 className="font-bold text-gray-900">Pilih Barang</h3>
              <button onClick={() => setIsCatalogOpen(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-3 border-b">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input autoFocus type="text" value={catalogSearch} onChange={e => setCatalogSearch(e.target.value)} placeholder="Cari alat..." className="w-full pl-9 pr-3 py-2 border rounded-lg" />
              </div>
            </div>
            <div className="overflow-y-auto p-2 flex-1">
              {catalog.filter(c => c.name.toLowerCase().includes(catalogSearch.toLowerCase())).map(c => (
                <button key={c.id} onClick={() => addCatalogItem(c)} className="w-full text-left p-3 hover:bg-sky-50 rounded-lg flex justify-between items-center border-b border-transparent">
                  <span className="font-medium text-sm text-gray-800">{c.name}</span>
                  <span className="text-sky-600 text-sm font-semibold">Rp {c.pricePerDay.toLocaleString()}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
