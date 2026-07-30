'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Search, Plus, Trash2, Save, ShoppingCart, Camera, Image as ImageIcon, RefreshCcw, CheckCircle } from 'lucide-react';
import Swal from 'sweetalert2';
import Webcam from 'react-webcam';
import { playBeep, playShutter, playSuccess } from '@/utils/sound';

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

  // QRIS and Camera states
  const [qrisUrl, setQrisUrl] = useState<string | null>(null);
  const [qrisLoading, setQrisLoading] = useState(false);
  const [midtransOrderId, setMidtransOrderId] = useState<string | null>(null);
  const [photoTransfer, setPhotoTransfer] = useState<string | null>(null);
  const [captureMode, setCaptureMode] = useState<'transfer' | null>(null);
  const webcamRef = useRef<Webcam>(null);
  const qrisSavedRef = useRef(false);

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc && captureMode) {
      if (captureMode === 'transfer') {
        playBeep();
        setPhotoTransfer(imageSrc);
      }
      setCaptureMode(null);
    }
  }, [captureMode]);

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

  useEffect(() => {
    if (additionalPaymentMethod === 'QRIS' && !qrisUrl && order) {
      const nominal = additionalPaymentStatus === 'DP' ? Number(additionalDpNominal || 0) : sisaTagihan;
      if (nominal > 0) {
        const timer = setTimeout(() => {
          generateQris(Math.round(nominal));
        }, 800);
        return () => clearTimeout(timer);
      }
    }
  }, [additionalPaymentMethod, additionalPaymentStatus, additionalDpNominal, sisaTagihan, qrisUrl, order]);

  const generateQris = async (nominal: number) => {
    setQrisLoading(true);
    try {
      const res = await fetch('/api/payment/qris', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          grossAmount: nominal,
        })
      });
      const data = await res.json();
      if (data.success) {
        setQrisUrl(data.qrCodeUrl);
        setMidtransOrderId(data.midtransOrderId);
      } else {
        throw new Error(data.error);
      }
    } catch (err: any) {
      if (err.message.includes('orderId') && err.message.includes('grossAmount')) return;
      Swal.fire('Error', 'Gagal memuat QRIS: ' + err.message, 'error');
    } finally {
      setQrisLoading(false);
    }
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (qrisUrl && midtransOrderId) {
      interval = setInterval(async () => {
        try {
          const res = await fetch(`/api/payment/status?orderId=${midtransOrderId}`);
          const data = await res.json();
          if (data.success && (data.transaction_status === 'settlement' || data.transaction_status === 'capture')) {
            clearInterval(interval);
            playSuccess();
            // Auto-save after QRIS payment success
            if (!qrisSavedRef.current) {
              qrisSavedRef.current = true;
              Swal.fire({
                title: 'Pembayaran QRIS Berhasil!',
                text: 'Menyimpan pesanan otomatis...',
                icon: 'success',
                timer: 1500,
                showConfirmButton: false,
                allowOutsideClick: false
              });
              // Small delay to let the success animation show
              setTimeout(() => {
                handleSave();
              }, 1600);
            }
          }
        } catch (e) {
          console.error('Failed to poll status', e);
        }
      }, 5000);
    }
    return () => clearInterval(interval);
  }, [qrisUrl, midtransOrderId]);

  const handleSave = async () => {
    if (addedItems.length === 0) {
      return Swal.fire('Tidak ada perubahan', 'Tambahkan barang terlebih dahulu.', 'info');
    }

    setIsSaving(true);
    try {
      const allItems = [
        ...originalItems, 
        ...addedItems.map(item => ({
          ...item,
          additionalPaymentStatus: additionalPaymentStatus,
          additionalPaymentMethod: additionalPaymentMethod,
        }))
      ];
      
      const payload = {
        orderId: order.id,
        customerInfo: {
          name: order.customer,
          phone: order.phone || '',
          gender: order.gender || '',
          address: order.address || '',
          institution: order.institution || '',
          dpNominal: order.dpNominal || 0,
          paymentMethod: order.paymentMethod || 'Cash',
        },
        items: allItems,
        isEditMode: true,
        // Global dates (unchanged from original to not break backward compat)
        startDate: order.startDate,
        endDate: order.endDate,
        // Override totals
        totalPerDay: allItems.reduce((acc, item) => acc + (Number(item.pricePerDay) * item.qty), 0),
        grandTotal: newGrandTotal,
        discountAmount: discountAmount,
        paymentStatus: order.paymentStatus, // Preserve original payment status
        // New payment transaction
        additionalPayment: (additionalPaymentStatus === 'DP' || additionalPaymentStatus === 'Lunas') ? {
          status: additionalPaymentStatus,
          method: additionalPaymentMethod,
          nominal: additionalPaymentStatus === 'Lunas' ? sisaTagihan : additionalDpNominal
        } : null,
        photoProofUrl: photoTransfer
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

              {(additionalPaymentStatus === 'DP' || additionalPaymentStatus === 'Lunas') && additionalPaymentMethod === 'QRIS' && (
                <div className="mt-4 flex flex-col items-center justify-center p-4 bg-white border border-gray-200 rounded-lg">
                  {qrisLoading ? (
                    <div className="flex flex-col items-center justify-center py-6">
                      <RefreshCcw className="w-8 h-8 animate-spin text-sky-600 mb-2" />
                      <p className="text-sm font-medium text-gray-600">Membuat QRIS...</p>
                    </div>
                  ) : qrisUrl ? (
                    <div className="flex flex-col items-center w-full">
                      <img src="/qris-logo.png" alt="QRIS" className="h-8 mx-auto mb-2 object-contain" />
                      <div className="bg-white p-2 border-2 border-gray-100 rounded-xl mb-3 shadow-sm w-full max-w-[250px]">
                        <img src={qrisUrl} alt="QRIS Payment" className="w-full h-auto object-contain" />
                      </div>
                      <p className="text-[10px] text-gray-400 text-center px-4">Didukung oleh Midtrans. Saldo akan otomatis terverifikasi jika pembayaran berhasil.</p>
                    </div>
                  ) : (
                    <button 
                      onClick={() => {
                        let nominal = additionalPaymentStatus === 'DP' ? Number(additionalDpNominal || 0) : sisaTagihan;
                        if (nominal > 0) generateQris(Math.round(nominal));
                      }}
                      className="text-sky-600 text-sm font-bold flex items-center gap-1 mt-2"
                    >
                      <RefreshCcw className="w-4 h-4" /> Buat Ulang QRIS
                    </button>
                  )}
                </div>
              )}

              {(additionalPaymentStatus === 'DP' || additionalPaymentStatus === 'Lunas') && additionalPaymentMethod === 'Transfer' && (
                <div className="mt-4 border border-gray-200 rounded-xl p-4 bg-gray-50">
                  <h4 className="font-bold text-gray-800 text-sm mb-3 flex items-center gap-2"><ImageIcon className="w-4 h-4 text-sky-600" /> Bukti Transfer (Opsional)</h4>
                  {!photoTransfer && !captureMode ? (
                    <div className="grid grid-cols-2 gap-3">
                      <button onClick={() => setCaptureMode('transfer')} className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-gray-300 rounded-lg hover:bg-gray-100 transition-colors">
                        <Camera className="w-6 h-6 text-gray-400 mb-1" />
                        <span className="text-xs font-medium text-gray-600">Kamera</span>
                      </button>
                      <label className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-gray-300 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors">
                        <ImageIcon className="w-6 h-6 text-gray-400 mb-1" />
                        <span className="text-xs font-medium text-gray-600">Galeri</span>
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            const reader = new FileReader();
                            reader.onload = (e) => setPhotoTransfer(e.target?.result as string);
                            reader.readAsDataURL(e.target.files[0]);
                          }
                        }} />
                      </label>
                    </div>
                  ) : captureMode === 'transfer' ? (
                    <div className="relative rounded-lg overflow-hidden bg-black aspect-video max-h-64 flex flex-col">
                      <Webcam audio={false} ref={webcamRef} screenshotFormat="image/jpeg" videoConstraints={{ facingMode: 'environment' }} className="w-full h-full object-cover" />
                      <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4 px-4">
                        <button onClick={() => setCaptureMode(null)} className="p-3 bg-red-500 rounded-full text-white shadow-lg"><X className="w-6 h-6" /></button>
                        <button onClick={capture} className="p-3 bg-white rounded-full text-sky-600 shadow-lg border-4 border-gray-200"><Camera className="w-6 h-6" /></button>
                      </div>
                    </div>
                  ) : (
                    <div className="relative rounded-lg overflow-hidden border border-gray-200">
                      <img src={photoTransfer!} alt="Bukti Transfer" className="w-full h-48 object-cover" />
                      <button onClick={() => setPhotoTransfer(null)} className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full shadow-md"><Trash2 className="w-4 h-4" /></button>
                      <div className="absolute bottom-2 right-2 bg-green-500 text-white px-2 py-1 rounded text-xs font-bold flex items-center gap-1 shadow-md">
                        <CheckCircle className="w-3 h-3" /> Tersimpan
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
