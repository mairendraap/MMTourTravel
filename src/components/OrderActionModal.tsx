'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Clock, CheckCircle, X, RefreshCcw, Camera, Image as ImageIcon, FileText, Send, AlertTriangle, PenTool } from 'lucide-react';
import { playBeep, playShutter, playSuccess } from '@/utils/sound';
import Webcam from 'react-webcam';
import { toJpeg } from 'html-to-image';
import Swal from 'sweetalert2';
import ReturnReceiptGenerator, { ReturnReceiptRef } from '@/components/ReturnReceiptGenerator';
import PickupInvoiceGenerator, { PickupInvoiceRef } from '@/components/PickupInvoiceGenerator';
import EditOrderModal from '@/components/EditOrderModal';
import { parseOrderItems } from '@/utils/order-utils';
import { newSignatureSessionId } from '@/utils/signature-store';

function OrderSummaryDetails({ order }: { order: any }) {
  const parsed = parseOrderItems(order);
  
  if (!parsed.hasParsedItems) {
    const totalSewa = Number(order.total) + Number(order.discountAmount || 0);
    const totalDibayar = (order.paymentStatus === 'Lunas' ? totalSewa : Number(order.dpNominal || 0)) + parsed.additionalPaid;
    const sisaTagihan = Math.max(0, totalSewa - totalDibayar);

    return (
      <>
        <div className="bg-gray-50 p-4 rounded-lg border border-gray-100 mt-4">
          <p className="text-sm text-gray-500 font-medium mb-2">Daftar Alat</p>
          <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
            <ul className="list-disc list-inside space-y-1 text-gray-700">
              {parsed.originalItems.map((item: any, idx: number) => (
                <li key={idx}><span className="font-medium">{item.name}</span> ({item.qty}x)</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm space-y-2 mt-4">
          <h4 className="font-bold text-gray-800 border-b border-gray-100 pb-2 mb-3">Rincian Pembayaran</h4>
          <div className="flex justify-between text-sm text-gray-600 font-bold">
            <span>Total Sewa (Grand Total):</span>
            <span>Rp {totalSewa.toLocaleString('id-ID')}</span>
          </div>
          <div className="flex justify-between text-sm text-emerald-600 font-bold">
            <span>Sudah Dibayar:</span>
            <span>Rp {totalDibayar.toLocaleString('id-ID')}</span>
          </div>
          <div className="flex justify-between font-black text-lg text-gray-900 pt-3 border-t border-gray-100 mt-2">
            <span>Sisa Tagihan:</span>
            <span className={sisaTagihan > 0 ? "text-amber-600" : "text-sky-700"}>Rp {sisaTagihan.toLocaleString('id-ID')}</span>
          </div>
        </div>
      </>
    );
  }

  const totalSewa = parsed.subTotal;
  const totalDibayar = parsed.originalPaid + parsed.additionalPaid;
  const sisaTagihan = parsed.sisaTagihan;

  return (
    <>
      <div className="bg-gray-50 p-4 rounded-lg border border-gray-100 mt-4">
        <p className="text-sm text-gray-500 font-medium mb-2">Daftar Alat Awal</p>
        <div className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm mb-4">
          <ul className="list-disc list-inside space-y-1 text-gray-700">
            {parsed.originalItems.map((item: any, idx: number) => (
              <li key={idx}><span className="font-medium">{item.name}</span> ({item.qty}x)</li>
            ))}
          </ul>
        </div>

        {parsed.addedItems.length > 0 && (
          <>
            <p className="text-sm text-sky-600 font-bold mb-2">Tambahan Alat</p>
            <div className="bg-sky-50 p-3 rounded-lg border border-sky-200 shadow-sm mb-2">
              <ul className="list-disc list-inside space-y-1 text-gray-700">
                {parsed.addedItems.map((item: any, idx: number) => (
                  <li key={idx}><span className="font-medium">{item.name}</span> ({item.qty}x)</li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm space-y-2 mt-4">
        <h4 className="font-bold text-gray-800 border-b border-gray-100 pb-2 mb-3">Rincian Pembayaran Keseluruhan</h4>
        <div className="flex justify-between text-sm text-gray-600 font-bold">
          <span>Total Sewa (Grand Total):</span>
          <span>Rp {totalSewa.toLocaleString('id-ID')}</span>
        </div>
        {parsed.discountAmount > 0 && (
          <div className="flex justify-between text-sm text-gray-500 font-medium">
            <span>Diskon:</span>
            <span>- Rp {parsed.discountAmount.toLocaleString('id-ID')}</span>
          </div>
        )}
        <div className="flex justify-between text-sm text-emerald-600 font-bold mt-1">
          <span>Sudah Dibayar:</span>
          <span>Rp {totalDibayar.toLocaleString('id-ID')}</span>
        </div>
        <div className="flex justify-between font-black text-lg text-gray-900 pt-3 border-t border-gray-100 mt-2">
          <span>Sisa Tagihan:</span>
          <span className={sisaTagihan > 0 ? "text-amber-600" : "text-sky-700"}>Rp {sisaTagihan.toLocaleString('id-ID')}</span>
        </div>
      </div>
    </>
  );
}

interface OrderActionModalProps {
  selectedOrder: any;
  onClose: () => void;
  onRefresh: () => void;
}

export default function OrderActionModal({ selectedOrder, onClose, onRefresh }: OrderActionModalProps) {
  const [now, setNow] = useState(new Date());
  
  const [isCompleting, setIsCompleting] = useState(false);
  const [isConfirmingTransfer, setIsConfirmingTransfer] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState(0); // 0 = Detail, 1 = Payment Checkout
  const [checkoutMode, setCheckoutMode] = useState<'return' | 'pickup'>('return');
  
  const [checkoutPaymentMethod, setCheckoutPaymentMethod] = useState('Cash');
  const [pickupDpNominal, setPickupDpNominal] = useState<number>(0);

  // Dynamic QRIS states
  const [qrisUrl, setQrisUrl] = useState<string | null>(null);
  const [qrisLoading, setQrisLoading] = useState(false);
  const [midtransOrderId, setMidtransOrderId] = useState<string | null>(null);
  const [pickupPaymentStatus, setPickupPaymentStatus] = useState<string>('Lunas');
  const [dpInputAmount, setDpInputAmount] = useState<number | ''>('');
  
  // Signature States
  const [signatureUrl, setSignatureUrl] = useState<string | null>(selectedOrder.signatureUrl || null);
  const [signatureSessionId, setSignatureSessionId] = useState<string | null>(null);
  const [isWaitingSignature, setIsWaitingSignature] = useState(false);
  
  // Signature Polling Effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isWaitingSignature && signatureSessionId) {
      interval = setInterval(async () => {
        try {
          const res = await fetch(`/api/signature/status?sessionId=${signatureSessionId}`);
          const data = await res.json();
          if (data.success && data.session?.status === 'completed' && data.session?.signatureUrl) {
            setSignatureUrl(data.session.signatureUrl);
            setIsWaitingSignature(false);
            Swal.fire({
              toast: true,
              position: 'top-end',
              icon: 'success',
              title: 'Tanda Tangan Diterima!',
              showConfirmButton: false,
              timer: 3000
            });
          }
        } catch (err) {}
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [isWaitingSignature, signatureSessionId]);
  
  const receiptRef = useRef<ReturnReceiptRef>(null);
  const pickupInvoiceRef = useRef<PickupInvoiceRef>(null);
  const [isEditing, setIsEditing] = useState(false);
  const webcamRef = useRef<Webcam>(null);

  // Webcam States
  const [photoKtp, setPhotoKtp] = useState<string | null>(null);
  const [photoCustomer, setPhotoCustomer] = useState<string | null>(null);
  const [photoTransfer, setPhotoTransfer] = useState<string | null>(null);
  const [captureMode, setCaptureMode] = useState<'ktp' | 'customer' | 'transfer' | null>(null);
  
  const [isProcessingPickup, setIsProcessingPickup] = useState(false);
  const [autoSendWa, setAutoSendWa] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Device Sync Polling
  useEffect(() => {
    const syncSession = localStorage.getItem('mmtourandtravel_sync_session');
    if (!syncSession) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/sync?session=${syncSession}`);
        const data = await res.json();
        
        if (data.success && data.data) {
          const { action, payload } = data.data;
          
          let handled = false;
          if (action === 'PHOTO_KTP' && payload) {
            setPhotoKtp(payload);
            handled = true;
          } else if (action === 'PHOTO_CUSTOMER' && payload) {
            setPhotoCustomer(payload);
            handled = true;
          } else if (action === 'PHOTO_TRANSFER' && payload) {
            setPhotoTransfer(payload);
            handled = true;
          }
          
          if (handled) {
            // Clear the action so it doesn't trigger again
            await fetch('/api/sync', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ session: syncSession, clear: true })
            });
            playShutter();
            
            // Show toast notification
            Swal.fire({
              toast: true,
              position: 'top-end',
              icon: 'success',
              title: 'Foto diterima dari HP',
              showConfirmButton: false,
              timer: 3000
            });
          }
        }
      } catch (err) {}
    }, 1500);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (selectedOrder) {
      setPhotoKtp(null);
      setPhotoCustomer(null);
      setPhotoTransfer(null);
      setCaptureMode(null);
      setCheckoutStep(0);
      setCheckoutPaymentMethod('Cash');
      setQrisUrl(null);
      setMidtransOrderId(null);
      setMidtransOrderId(null);
      setPickupPaymentStatus(selectedOrder.paymentStatus || 'Lunas');
      setDpInputAmount('');
    }
  }, [selectedOrder]);

  const addedItemsTotal = useMemo(() => {
    try {
      if (selectedOrder?.itemsJson) {
        const parsed = JSON.parse(selectedOrder.itemsJson);
        let sum = 0;
        if (Array.isArray(parsed)) {
          parsed.forEach((item: any) => {
            if (item.isNew && item.price) {
              sum += (Number(item.price) || 0) * (Number(item.qty) || 1);
            }
          });
        }
        return sum;
      }
    } catch (e) {}
    return 0;
  }, [selectedOrder]);

  // Generate QRIS when payment method changes to QRIS
  useEffect(() => {
    if (checkoutPaymentMethod === 'QRIS' && !qrisUrl && selectedOrder) {
      let nominal = 0;
      if (checkoutMode === 'pickup' && pickupPaymentStatus === 'DP') {
        // Pickup DP: use manually entered DP amount
        nominal = Number(dpInputAmount || 0);
      } else if (selectedOrder.paymentStatus === 'DP') {
        // Regular DP order: generate QRIS for the DP nominal amount
        nominal = Number(selectedOrder.dpNominal || 0);
      } else if (selectedOrder.paymentStatus === 'Lunas') {
        nominal = addedItemsTotal;
      } else {
        // Full payment (Lunas) or other statuses: pay the remaining total
        nominal = selectedOrder.paymentStatus === 'Lunas' ? Math.max(0, addedItemsTotal - Number(selectedOrder.dpNominal || 0)) : Math.max(0, Number(selectedOrder.total) - Number(selectedOrder.dpNominal || 0));
      }
      if (nominal > 0) {
        const timer = setTimeout(() => {
          generateQris(Math.round(nominal));
        }, 800);
        return () => clearTimeout(timer);
      }
    }
  }, [checkoutPaymentMethod, selectedOrder, qrisUrl, checkoutMode, pickupPaymentStatus, dpInputAmount]);

  const generateQris = async (nominal: number) => {
    setQrisLoading(true);
    try {
      const res = await fetch('/api/payment/qris', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          grossAmount: nominal,
          customerName: selectedOrder.customer,
          customerPhone: selectedOrder.phone,
          customerAddress: selectedOrder.address,
          institution: selectedOrder.institution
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

  // Poll for QRIS payment status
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
            Swal.fire({
              title: 'Pembayaran Berhasil!',
              text: 'Sistem sedang memproses pesanan...',
              icon: 'success',
              timer: 1500,
              showConfirmButton: false
            }).then(() => {
              if (checkoutMode === 'pickup') {
                handlePickup();
              } else {
                confirmCheckout(true);
              }
            });
          }
        } catch (e) {
          console.error('Polling error', e);
        }
      }, 5000); // Check every 5 seconds
    }
    return () => clearInterval(interval);
  }, [qrisUrl, midtransOrderId, checkoutMode, selectedOrder]);

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc && captureMode) {
      if (captureMode === 'transfer') playBeep();
      else playShutter();
      
      if (captureMode === 'ktp') setPhotoKtp(imageSrc);
      if (captureMode === 'customer') setPhotoCustomer(imageSrc);
      if (captureMode === 'transfer') setPhotoTransfer(imageSrc);
      setCaptureMode(null);
    }
  }, [webcamRef, captureMode]);

  const isValidPhoto = (url: string | null | undefined) => {
    if (!url) return false;
    if (url.startsWith('Tidak Ada') || url.startsWith('Gagal')) return false;
    return true;
  };

  const getComputedStatus = (rental: any) => {
    if (rental.scheduleStatus === 'Book' || rental.status === 'Book') return 'waiting';
    if (rental.status === 'Sedang Disewa' || rental.status === 'Sedang Dipinjam') {
      const current = new Date().getTime();
      let target = new Date(rental.endDate).getTime();
      if (!rental.endDate.includes(':')) {
        target = new Date(rental.endDate + 'T23:59:00').getTime();
      }
      if (isNaN(target) && rental.endDate) target = new Date(rental.endDate.replace('T', ' ')).getTime();
      return (target - current < 0) ? 'late' : 'picked_up';
    }
    return 'picked_up';
  };

  // Sewa alat dari website yang dibayar lewat transfer: admin menandai lunas sebelum alat diambil.
  const awaitingTransfer =
    selectedOrder.status === 'Book' &&
    selectedOrder.paymentStatus === 'Booking' &&
    String(selectedOrder.notes || '').startsWith('Pesanan dari website');

  const confirmTransfer = async () => {
    const answer = await Swal.fire({
      title: 'Transfer sudah masuk?',
      text: `Pastikan Rp ${Number(selectedOrder.total).toLocaleString('id-ID')} dari ${selectedOrder.customer} sudah ada di rekening. Pesanan ditandai lunas dan dicatat di Keuangan.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#16a34a',
      confirmButtonText: 'Ya, sudah masuk',
      cancelButtonText: 'Batal',
    });
    if (!answer.isConfirmed) return;

    setIsConfirmingTransfer(true);
    try {
      const res = await fetch('/api/admin/gear-orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: selectedOrder.id }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      playSuccess();
      await Swal.fire('Lunas', 'Tiket pelanggan di website sekarang berstatus lunas.', 'success');
      onRefresh();
      onClose();
    } catch (error) {
      Swal.fire('Gagal', error instanceof Error && error.message ? error.message : 'Status belum bisa diubah. Coba lagi.', 'error');
    } finally {
      setIsConfirmingTransfer(false);
    }
  };

  const handlePickup = async () => {
    if (!selectedOrder) return;
    
    const hasKtp = (selectedOrder.photoKtp && selectedOrder.photoKtp !== 'Tidak Ada' && selectedOrder.photoKtp !== 'Gagal Upload') || photoKtp;
    const hasCustomer = (selectedOrder.photoCustomer && selectedOrder.photoCustomer !== 'Tidak Ada' && selectedOrder.photoCustomer !== 'Gagal Upload') || photoCustomer;

    if (!hasKtp || !hasCustomer) {
      return Swal.fire('Wajib Foto', 'Foto KTP dan Setengah Badan pelanggan WAJIB diisi (lengkap) sebelum alat diserahkan ke pelanggan!', 'warning');
    }

    if (checkoutStep === 0 && pickupPaymentStatus !== selectedOrder.paymentStatus && pickupPaymentStatus !== 'Belum Lunas') {
      setCheckoutMode('pickup');
      setCheckoutStep(1);
      return;
    }

    setCheckoutMode('pickup');
    confirmCheckout(true);
  };

  const initiateCompleteOrder = () => {
    setCheckoutMode('return');
    setCheckoutStep(1);
  };

  const confirmCheckout = async (skipConfirm: boolean | any = false) => {
    if (checkoutPaymentMethod === 'Transfer' && !photoTransfer) {
      return Swal.fire('Wajib Foto', 'Silakan ambil foto struk transfer / bukti pembayaran terlebih dahulu.', 'warning');
    }

    if (skipConfirm !== true) {
      const title = checkoutMode === 'pickup' ? 'Selesaikan Pengambilan?' : 'Selesaikan Pesanan?';
      const text = checkoutMode === 'pickup' ? 'Tandai alat telah diambil dan simpan data pembayaran?' : 'Terima pengembalian dan tandai pesanan ini sebagai SELESAI?';

      const confirmResult = await Swal.fire({
        title: title,
        text: text,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#16a34a',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Ya, Selesaikan!',
        cancelButtonText: 'Batal'
      });
      
      if (!confirmResult.isConfirmed) return;
    }

    setIsCompleting(true);
    try {
      let proofUrl = null;
      if (photoTransfer) {
        proofUrl = photoTransfer; // Send base64 directly to backend
      }
      
      const totalAmount = Number(selectedOrder.total);
      const dpPaid = Number(selectedOrder.dpNominal || 0);
      let nominalPaid = selectedOrder.paymentStatus === 'Lunas' ? addedItemsTotal : Math.max(0, totalAmount - dpPaid);

      if (checkoutMode === 'pickup') {
         if (pickupPaymentStatus === 'DP') {
            if (!dpInputAmount || Number(dpInputAmount) <= 0) {
              return Swal.fire('Data Tidak Lengkap', 'Harap masukkan nominal DP terlebih dahulu!', 'warning');
            }
            nominalPaid = Number(dpInputAmount);
         } else if (pickupPaymentStatus === 'Belum Lunas') {
            nominalPaid = 0;
         }
      }

      const transType = checkoutMode === 'pickup' ? (pickupPaymentStatus === 'DP' ? 'DP' : 'Pelunasan') : 'Pelunasan';

      if (checkoutMode === 'pickup') {
        const res = await fetch('/api/order/pickup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: selectedOrder.id,
            photoKtp,
            photoCustomer,
            paymentStatus: pickupPaymentStatus,
            nominalPaid,
            transType,
            paymentMethod: checkoutPaymentMethod,
            customerName: selectedOrder.customer,
            photoProofUrl: proofUrl,
            dpNominal: pickupPaymentStatus === 'DP' ? (Number(selectedOrder.dpNominal || 0) + nominalPaid) : 0,
            signatureUrl
          })
        });
        const data = await res.json();
        if (data.success) {
          await Swal.fire('Berhasil!', 'Alat berhasil diambil! Status pesanan kini Sedang Disewa.', 'success');
          let waResult: { waSent: boolean; waError?: string } | null = null;
          if (pickupInvoiceRef.current) {
            Swal.fire({ title: 'Memproses...', text: 'Membuat Invoice Update', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
            try {
              waResult = await pickupInvoiceRef.current.generateAndSend({
                id: selectedOrder.id,
                customer: selectedOrder.customer,
                phone: selectedOrder.phone || '',
                address: selectedOrder.address || '',
                institution: selectedOrder.institution,
                items: selectedOrder.items,
                itemsJson: selectedOrder.itemsJson,
                total: selectedOrder.total || '0',
                paymentStatus: pickupPaymentStatus,
                dpNominal: pickupPaymentStatus === 'DP' ? (Number(selectedOrder.dpNominal || 0) + nominalPaid) : 0,
                discountAmount: Number(selectedOrder.discountAmount) || 0,
                startDate: selectedOrder.startDate,
                endDate: selectedOrder.endDate,
                photoKtp: photoKtp || selectedOrder.photoKtp,
                photoCustomer: photoCustomer || selectedOrder.photoCustomer,
                transferUrl: proofUrl || selectedOrder.photoTransferUrl,
                gender: selectedOrder.gender || 'L',
                paymentMethod: checkoutPaymentMethod || selectedOrder.paymentMethod || 'Cash',
                signatureUrl: signatureUrl || selectedOrder.signatureUrl
              }, !autoSendWa);
            } catch (e) {
              console.error("Failed to generate/send invoice:", e);
            }
            Swal.close();
          }
          if (waResult && !waResult.waSent && waResult.waError && autoSendWa) {
            await Swal.fire('Invoice Gagal Dikirim', 'Alat sudah diambil dan invoice sudah diunduh, namun gagal dikirim ke WhatsApp: ' + waResult.waError, 'warning');
          }
          onRefresh();
          onClose();
        } else {
          throw new Error(data.error);
        }
      } else {
        await completeOrder(selectedOrder, transType, checkoutPaymentMethod, nominalPaid, proofUrl);
      }
    } catch (e: any) {
      Swal.fire('Error', e.message, 'error');
      setIsCompleting(false);
    }
  };

  const completeOrder = async (orderData: any, transType: string = 'Pelunasan', paymentMethod: string = 'Cash', nominalPaid: number = 0, proofUrl: string | null = null, isUnpaidReturn: boolean = false, updatedPaymentStatus?: string) => {
    try {
      const res = await fetch('/api/order/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          orderId: orderData.id,
          transType,
          paymentMethod,
          nominalPaid,
          customerName: orderData.customer,
          photoProofUrl: proofUrl,
          isUnpaidReturn,
          updatedPaymentStatus,
          signatureUrl
        })
      });

      const result = await res.json();
      if (result.success) {
        let waResult: { waSent: boolean; waError?: string } | null = null;
        if (receiptRef.current) {
          try {
            waResult = await receiptRef.current.generateAndSend({
              id: orderData.id,
              customer: orderData.customer,
              phone: orderData.phone || '',
              address: orderData.address || '',
              institution: orderData.institution,
              items: orderData.items,
              itemsJson: orderData.itemsJson,
              total: orderData.total || '0',
              paymentStatus: updatedPaymentStatus || (isUnpaidReturn ? 'Belum Lunas' : 'Lunas'),
              dpNominal: Number(orderData.dpNominal) || 0,
              discountAmount: Number(orderData.discountAmount) || 0,
              startDate: orderData.startDate,
              endDate: orderData.endDate,
              photoKtp: orderData.photoKtp,
              photoCustomer: orderData.photoCustomer,
              transferUrl: proofUrl || orderData.photoTransferUrl,
              gender: orderData.gender || 'L',
              paymentMethod: paymentMethod || orderData.paymentMethod || 'Cash',
              signatureUrl: signatureUrl || orderData.signatureUrl
            }, !autoSendWa);
          } catch (e) {
            console.error("Failed to generate/send receipt:", e);
          }
          Swal.close();
        }
        
        if (waResult && !waResult.waSent && waResult.waError && autoSendWa) {
          await Swal.fire(
            'Pesanan Selesai',
            'Pesanan berhasil diselesaikan dan nota sudah diunduh, namun gagal dikirim ke WhatsApp: ' + waResult.waError,
            'warning'
          );
        } else {
          await Swal.fire('Berhasil!', 'Pesanan berhasil diselesaikan. Nota sudah diunduh & dikirim ke WA pelanggan.', 'success');
        }
        onRefresh();
        onClose();
      } else {
        Swal.fire('Gagal', 'Gagal menyelesaikan pesanan: ' + result.error, 'error');
      }
    } catch (err: any) {
      Swal.fire('Error', 'Terjadi kesalahan: ' + err.message, 'error');
    } finally {
      setIsCompleting(false);
    }
  };

  const requestSignature = async () => {
    const sId = newSignatureSessionId(selectedOrder.id);
    setSignatureSessionId(sId);
    setIsWaitingSignature(true);
    const signUrl = `${window.location.origin}/admin/sign?sessionId=${sId}`;
    
    try {
      const QRCode = (await import('qrcode')).default;
      const qrDataUrl = await QRCode.toDataURL(signUrl, { width: 250, margin: 1, color: { dark: '#0284c7', light: '#ffffff' } });
      
      Swal.fire({
        title: 'Customer Signature',
        html: `
          <div class="flex justify-center my-4">
            <img src="${qrDataUrl}" alt="QR Code" class="w-64 h-64 border rounded-xl" />
          </div>
        `,
        showConfirmButton: true,
        confirmButtonText: 'Tutup QR (Batal)',
        confirmButtonColor: '#d1d5db',
        allowOutsideClick: false,
      }).then(() => {
        setIsWaitingSignature(false);
      });
    } catch (e) {
      console.error('Failed to generate QR', e);
      Swal.fire('Error', 'Gagal membuat QR Code', 'error');
      setIsWaitingSignature(false);
    }
  };

  const sendBillingWA = async () => {
    try {
      const el = document.getElementById('billing-capture-area');
      if (!el) return Swal.fire('Error', 'Elemen tagihan tidak ditemukan', 'error');
      
      Swal.fire({ title: 'Menyiapkan Tagihan...', text: 'Membuat gambar tagihan...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
      
      // Allow slight delay for rendering if needed
      await new Promise(r => setTimeout(r, 100));
      
      const dataUrl = await toJpeg(el, {
        pixelRatio: 2,
        backgroundColor: '#f0f9ff',
        quality: 0.8,
        cacheBust: true
      });
      const blob = await fetch(dataUrl).then(res => res.blob());
      
      if (!blob) return Swal.fire('Error', 'Gagal membuat gambar', 'error');
      
      const formData = new FormData();
      let formattedPhone = (selectedOrder.phone || '').trim().replace(/\D/g, '');
      if (formattedPhone.startsWith('0')) formattedPhone = '62' + formattedPhone.substring(1);
      else if (formattedPhone.startsWith('8')) formattedPhone = '62' + formattedPhone;
      
      const totalAmount = Number(selectedOrder.total);
      let nominal = 0;
      if (checkoutMode === 'pickup' && pickupPaymentStatus === 'DP') {
        nominal = Number(dpInputAmount || 0);
      } else if (selectedOrder.paymentStatus === 'Lunas') {
        nominal = 0;
      } else {
        nominal = Math.max(0, Number(selectedOrder.total) - Number(selectedOrder.dpNominal || 0));
      }
      
      const safeOrderId = String(selectedOrder.id || 'order').replace(/[\\/:*?"<>|]/g, '_');
      const filename = `Tagihan_${safeOrderId}.jpg`;

      const message = `Halo *${selectedOrder.customer}*, berikut rincian tagihan pesanan Anda (Order: *${selectedOrder.id}*).\n\nSilakan lakukan transfer sebesar *Rp ${nominal.toLocaleString('id-ID')}* ke:\n🏦 *BCA 1801390523*\n👤 a.n. *Ananda Aldiansyah*\n\nMohon kirimkan bukti transfer/pembayaran jika sudah selesai. Terima kasih!`;
      
      formData.append('phone', formattedPhone);
      formData.append('orderId', selectedOrder.id);
      formData.append('message', message);
      formData.append('file', blob, filename);
      formData.append('filename', filename);
      
      Swal.fire({ title: 'Mengirim WA...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
      const res = await fetch('/api/whatsapp', { method: 'POST', body: formData });

      let data: any = null;
      try {
        data = await res.json();
      } catch {
        data = { success: false, error: `Respons server tidak valid (HTTP ${res.status}).` };
      }
      
      if (data?.success) {
        Swal.fire('Terkirim!', 'Informasi tagihan & rekening berhasil dikirim ke WhatsApp pelanggan.', 'success');
      } else {
        Swal.fire('Gagal', data?.error || 'Gagal kirim WA', 'error');
      }
    } catch (e: any) {
      Swal.fire('Error', e.message, 'error');
    }
  };

  if (!selectedOrder) return null;

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200"
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          // If in step 0 and not completed, go to step 1
          if (checkoutStep === 0 && selectedOrder.status === 'Booking') {
            e.preventDefault();
            setCheckoutMode('pickup');
            setCheckoutStep(1);
          } else if (checkoutStep === 0 && selectedOrder.status === 'Aktif') {
            e.preventDefault();
            setCheckoutMode('return');
            setCheckoutStep(1);
          } else if (checkoutStep === 1 && !isCompleting) {
            // Selesaikan Pesanan
            e.preventDefault();
            if (checkoutPaymentMethod !== 'Transfer' && checkoutPaymentMethod !== 'QRIS') {
              confirmCheckout(false);
            }
          }
        }
      }}
    >
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 shrink-0">
          <h3 className="text-xl font-bold text-gray-900">
            {checkoutStep === 0 ? 'Detail Pesanan' : (checkoutMode === 'pickup' ? 'Pembayaran Pengambilan' : (selectedOrder.paymentStatus === 'Lunas' && addedItemsTotal === 0 ? 'Pengembalian Pesanan' : 'Pelunasan Pesanan'))}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-100 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        {selectedOrder.status === 'Selesai' || (selectedOrder.status === 'Selesai (Belum Lunas)' && checkoutStep === 0) ? (
          <div className="p-6 space-y-6 overflow-y-auto bg-gray-50/30">
            {selectedOrder.status === 'Selesai (Belum Lunas)' ? (
              <div className="bg-purple-50 border border-purple-200 rounded-xl p-5 shadow-sm text-center">
                <AlertTriangle className="w-12 h-12 text-purple-500 mx-auto mb-2" />
                <h3 className="text-xl font-black text-purple-800 uppercase tracking-wide">Tunggakan (Belum Lunas)</h3>
                <p className="text-sm text-purple-700 font-medium">Alat telah dikembalikan, namun tagihan belum lunas sepenuhnya.</p>
              </div>
            ) : (
              <div className="bg-green-50 border border-green-200 rounded-xl p-5 shadow-sm text-center">
                <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-2" />
                <h3 className="text-xl font-black text-green-800 uppercase tracking-wide">Pesanan Selesai</h3>
                <p className="text-sm text-green-700 font-medium">Alat telah dikembalikan & pembayaran lunas.</p>
              </div>
            )}
            
            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
              <h4 className="font-bold text-gray-800 border-b border-gray-100 pb-2 mb-3">Detail Pelanggan</h4>
              <p className="font-bold text-gray-900 text-lg">{selectedOrder.customer}</p>
              {selectedOrder.institution && (
                <p className="text-gray-700 text-sm mt-1 font-medium bg-gray-100 px-2 py-0.5 rounded inline-block mb-1">{selectedOrder.institution}</p>
              )}
              <p className="text-gray-600">{selectedOrder.phone}</p>
              <p className="text-gray-600 text-sm mt-1">{selectedOrder.address || '-'}</p>
            </div>

            <OrderSummaryDetails order={selectedOrder} />

            {selectedOrder.photoTransferUrl && selectedOrder.photoTransferUrl !== 'Tidak Ada' && (
              <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
                <h4 className="font-bold text-gray-800 border-b border-gray-100 pb-2 mb-3 text-center">Lampiran Bukti Transfer</h4>
                <a href={selectedOrder.photoTransferUrl} target="_blank" rel="noreferrer" className="block w-full bg-gray-100 rounded-lg overflow-hidden hover:opacity-90 transition-opacity">
                  <img src={selectedOrder.photoTransferUrl} alt="Bukti Transfer" className="w-full h-auto object-contain max-h-[300px] mx-auto" />
                </a>
              </div>
            )}
            
            <button 
              onClick={async () => {
                if (receiptRef.current) {
                  await receiptRef.current.generateAndSend({
                    id: selectedOrder.id,
                    customer: selectedOrder.customer,
                    phone: selectedOrder.phone || '',
                    address: selectedOrder.address || '',
                    institution: selectedOrder.institution,
                    items: selectedOrder.items,
                    itemsJson: selectedOrder.itemsJson,
                    total: selectedOrder.total || '0',
                    paymentStatus: selectedOrder.status === 'Selesai (Belum Lunas)' ? 'Belum Lunas' : 'Lunas',
                    dpNominal: Number(selectedOrder.dpNominal) || 0,
                    discountAmount: Number(selectedOrder.discountAmount) || 0,
                    startDate: selectedOrder.startDate,
                    endDate: selectedOrder.endDate,
                    photoKtp: selectedOrder.photoKtp,
                    photoCustomer: selectedOrder.photoCustomer,
                    transferUrl: selectedOrder.photoTransferUrl,
                    gender: selectedOrder.gender || 'L',
                    paymentMethod: selectedOrder.paymentMethod || 'Cash',
                    signatureUrl: signatureUrl || selectedOrder.signatureUrl
                  }, true);
                  Swal.fire('Berhasil', 'Nota PDF berhasil dibuat ulang!', 'success');
                }
              }}
              className="w-full bg-sky-600 hover:bg-sky-700 text-white font-bold py-3 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2"
            >
              <FileText className="w-5 h-5" /> Cetak / Unduh Ulang Nota
            </button>

            {selectedOrder.status === 'Selesai (Belum Lunas)' && (
              <>
                <button 
                  onClick={async () => {
                    if (receiptRef.current) {
                      Swal.fire({ title: 'Mengirim WA...', text: 'Membuat PDF Nota Pengembalian dan mengirim ke pelanggan', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
                      const genResult = await receiptRef.current.generateAndSend({
                        id: selectedOrder.id,
                        customer: selectedOrder.customer,
                        phone: selectedOrder.phone || '',
                        address: selectedOrder.address || '',
                        institution: selectedOrder.institution,
                        items: selectedOrder.items,
                        itemsJson: selectedOrder.itemsJson,
                        total: selectedOrder.total || '0',
                        paymentStatus: selectedOrder.status === 'Selesai (Belum Lunas)' ? 'Belum Lunas' : 'Lunas',
                        dpNominal: Number(selectedOrder.dpNominal) || 0,
                        discountAmount: Number(selectedOrder.discountAmount) || 0,
                        startDate: selectedOrder.startDate,
                        endDate: selectedOrder.endDate,
                        photoKtp: selectedOrder.photoKtp,
                        photoCustomer: selectedOrder.photoCustomer,
                        transferUrl: selectedOrder.photoTransferUrl,
                        gender: selectedOrder.gender || 'L',
                        paymentMethod: selectedOrder.paymentMethod || 'Cash',
                        signatureUrl: signatureUrl || selectedOrder.signatureUrl
                      }, false); // skipWa = false
                      if (genResult.waSent) {
                        Swal.fire('Berhasil', 'Nota PDF berhasil dikirim via WA!', 'success');
                      } else {
                        Swal.fire('Gagal Kirim WA', genResult.waError || 'Nota PDF sudah diunduh, namun gagal dikirim ke WhatsApp.', 'warning');
                      }
                    }
                  }}
                  className="w-full bg-[#25D366] hover:bg-[#128C7E] text-white font-bold py-3 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2 mb-3"
                >
                  <Send className="w-5 h-5" /> Kirim Tagihan PDF ke WA Pelanggan
                </button>
                <button 
                  onClick={initiateCompleteOrder}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-3 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2"
                >
                  <AlertTriangle className="w-5 h-5" /> Lanjutkan ke Pembayaran / Penagihan (Manual)
                </button>
              </>
            )}
          </div>
        ) : checkoutStep === 0 ? (
        <div className="p-6 space-y-6 overflow-y-auto">
          <div className="flex justify-between items-start border-b border-gray-100 pb-4">
            <div>
              <h3 className="text-xl font-bold text-gray-900">{selectedOrder.id}</h3>
              <p className="text-sm font-medium text-gray-700">{selectedOrder.customer}</p>
              <p className="text-sm text-gray-500 mt-1">{selectedOrder.phone}</p>
            </div>
            <div className="text-right flex flex-col items-end gap-1">
              <span className={`inline-block px-3 py-1 text-xs font-bold rounded-full uppercase tracking-wider shadow-sm border ${getComputedStatus(selectedOrder) === 'waiting' ? 'bg-amber-400 text-black border-amber-500' : getComputedStatus(selectedOrder) === 'late' ? 'bg-red-600 text-white border-red-700' : 'bg-sky-600 text-white border-sky-700'}`}>
                {getComputedStatus(selectedOrder) === 'waiting' ? 'Menunggu Diambil' : getComputedStatus(selectedOrder) === 'late' ? 'Terlambat' : 'Sedang Disewa'}
              </span>
              <span className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded uppercase shadow-sm border ${selectedOrder.paymentStatus === 'Lunas' ? 'bg-green-600 text-white border-green-700' : selectedOrder.paymentStatus === 'DP' ? 'bg-amber-400 text-black border-amber-500' : selectedOrder.paymentStatus === 'Booking' ? 'bg-sky-500 text-white border-sky-600' : 'bg-red-600 text-white border-red-700'}`}>
                {selectedOrder.paymentStatus || 'Belum Lunas'}
              </span>
            </div>
          </div>

          {isValidPhoto(selectedOrder.photoCustomer) || isValidPhoto(selectedOrder.photoKtp) ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {isValidPhoto(selectedOrder.photoKtp) && (
                <div>
                  <p className="text-xs text-gray-500 font-medium mb-1">KTP / Identitas</p>
                  <a href={selectedOrder.photoKtp} target="_blank" rel="noreferrer" className="block w-full aspect-video bg-gray-100 rounded-lg overflow-hidden hover:opacity-90 transition-opacity">
                    <img src={selectedOrder.photoKtp} alt="KTP" className="w-full h-full object-cover" />
                  </a>
                </div>
              )}
              {isValidPhoto(selectedOrder.photoCustomer) && (
                <div>
                  <p className="text-xs text-gray-500 font-medium mb-1">Foto Setengah Badan</p>
                  <a href={selectedOrder.photoCustomer} target="_blank" rel="noreferrer" className="block w-full aspect-video bg-gray-100 rounded-lg overflow-hidden hover:opacity-90 transition-opacity">
                    <img src={selectedOrder.photoCustomer} alt="Setengah Badan" className="w-full h-full object-cover" />
                  </a>
                </div>
              )}
            </div>
          ) : null}

          {awaitingTransfer && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-5 mt-4">
              <h3 className="text-green-900 font-bold mb-1">Pesanan website, belum dibayar</h3>
              <p className="text-sm text-green-800 mb-4">
                Kalau pelanggan sudah transfer dan uangnya masuk rekening, tandai di sini. Tiketnya di website langsung berstatus lunas.
              </p>
              <button
                onClick={confirmTransfer}
                disabled={isConfirmingTransfer}
                className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-bold py-3 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2"
              >
                {isConfirmingTransfer ? <RefreshCcw className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                {isConfirmingTransfer ? 'Menyimpan...' : 'Transfer Sudah Masuk'}
              </button>
            </div>
          )}

          {getComputedStatus(selectedOrder) === 'waiting' && (
            <div className="bg-sky-50 border border-sky-200 rounded-xl p-5 shadow-inner mt-4">
              <h3 className="text-sky-900 font-bold mb-3 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-sky-600" /> Verifikasi Pelanggan & Ambil Alat
              </h3>
              
              <div className="mb-4 bg-white p-3 rounded-lg border border-sky-100">
                <label className="block text-sm font-bold text-gray-700 mb-1">Update Status Pembayaran</label>
                <select 
                  value={pickupPaymentStatus} 
                  onChange={e => setPickupPaymentStatus(e.target.value)} 
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:outline-none focus:border-sky-500 font-medium"
                >
                  <option value="Belum Lunas">Belum Bayar / Belum Lunas</option>
                  <option value="DP">DP (Down Payment)</option>
                  <option value="Lunas">Lunas</option>
                </select>
              </div>
              
                {/* KTP Inputs */}
                <input 
                  type="file" 
                  accept="image/*" 
                  capture="environment"
                  className="hidden" 
                  id="camera-input-ktp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => { setPhotoKtp(reader.result as string); playShutter(); };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  id="gallery-input-ktp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => { setPhotoKtp(reader.result as string); playShutter(); };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
                
                {/* Customer Inputs */}
                <input 
                  type="file" 
                  accept="image/*" 
                  capture="environment"
                  className="hidden" 
                  id="camera-input-customer"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => { setPhotoCustomer(reader.result as string); playShutter(); };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  id="gallery-input-customer"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => { setPhotoCustomer(reader.result as string); playShutter(); };
                      reader.readAsDataURL(file);
                    }
                  }}
                />

                <div className="mb-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <div className={`border border-dashed rounded-lg p-3 flex flex-col items-center justify-center text-center gap-2 transition-colors ${photoKtp ? 'border-green-300 bg-green-50' : 'border-sky-300 bg-white'}`}>
                        {photoKtp ? (
                          <><img src={photoKtp} alt="KTP" className="h-16 w-full rounded object-cover shadow-sm border border-gray-200" /><span className="text-[10px] font-bold text-green-700 uppercase">KTP Siap</span></>
                        ) : (
                          <><ImageIcon className="w-6 h-6 text-sky-400" /><span className="text-xs font-medium text-sky-700">Foto KTP</span></>
                        )}
                      </div>
                      <div className="flex gap-1">
                         <button onClick={() => setCaptureMode('ktp')} className="flex-1 text-[10px] bg-sky-100 text-sky-700 py-1.5 rounded hover:bg-sky-200 font-medium flex items-center justify-center gap-1"><Camera className="w-3 h-3"/> Kamera</button>
                         <button onClick={() => document.getElementById('gallery-input-ktp')?.click()} className="flex-1 text-[10px] bg-gray-100 text-gray-700 py-1.5 rounded hover:bg-gray-200 font-medium flex items-center justify-center gap-1"><ImageIcon className="w-3 h-3"/> Galeri</button>
                      </div>
                    </div>
                    
                    <div className="flex flex-col gap-2">
                      <div className={`border border-dashed rounded-lg p-3 flex flex-col items-center justify-center text-center gap-2 transition-colors ${photoCustomer ? 'border-green-300 bg-green-50' : 'border-sky-300 bg-white'}`}>
                        {photoCustomer ? (
                          <><img src={photoCustomer} alt="Customer" className="h-16 w-full rounded object-cover shadow-sm border border-gray-200" /><span className="text-[10px] font-bold text-green-700 uppercase">Foto Siap</span></>
                        ) : (
                          <><Camera className="w-6 h-6 text-sky-400" /><span className="text-xs font-medium text-sky-700">Setengah Badan</span></>
                        )}
                      </div>
                      <div className="flex gap-1">
                         <button onClick={() => setCaptureMode('customer')} className="flex-1 text-[10px] bg-sky-100 text-sky-700 py-1.5 rounded hover:bg-sky-200 font-medium flex items-center justify-center gap-1"><Camera className="w-3 h-3"/> Kamera</button>
                         <button onClick={() => document.getElementById('gallery-input-customer')?.click()} className="flex-1 text-[10px] bg-gray-100 text-gray-700 py-1.5 rounded hover:bg-gray-200 font-medium flex items-center justify-center gap-1"><ImageIcon className="w-3 h-3"/> Galeri</button>
                      </div>
                    </div>
                  </div>
                </div>

              <div className="mb-4 mt-2">
                <label className="flex items-center justify-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={autoSendWa} onChange={(e) => setAutoSendWa(e.target.checked)} className="w-4 h-4 text-sky-600 rounded focus:ring-sky-500" />
                  <span className="text-sm text-gray-700 font-medium">Kirim Invoice otomatis via WhatsApp</span>
                </label>
              </div>
              <button 
                onClick={requestSignature}
                className={`w-full flex items-center justify-center gap-2 px-6 py-3.5 ${signatureUrl ? 'bg-green-100 text-green-700 hover:bg-green-200 border border-green-300' : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'} rounded-xl font-bold transition-colors shadow-sm text-lg mt-2 mb-4`}
              >
                <PenTool className="w-6 h-6" />
                {signatureUrl ? 'Tanda Tangan Diterima' : (isWaitingSignature ? 'Menunggu Tanda Tangan...' : 'Minta Tanda Tangan Pelanggan (Opsional)')}
              </button>
              <button 
                onClick={handlePickup} 
                disabled={isProcessingPickup}
                className="w-full bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold py-3 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2"
              >
                {isProcessingPickup ? <RefreshCcw className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                {isProcessingPickup ? 'Memproses...' : (pickupPaymentStatus !== selectedOrder.paymentStatus && pickupPaymentStatus !== 'Belum Lunas' ? 'Lanjut ke Pembayaran' : 'Konfirmasi Alat Diambil')}
              </button>
              <p className="text-[10px] text-sky-700 text-center mt-2 opacity-80">Pastikan identitas pelanggan sesuai sebelum konfirmasi.</p>
            </div>
          )}

          {(getComputedStatus(selectedOrder) === 'picked_up' || getComputedStatus(selectedOrder) === 'late') && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-5 shadow-inner mt-4">
              <h3 className="text-green-900 font-bold mb-3 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" /> Proses Pengembalian Alat
              </h3>
              <p className="text-sm text-green-800 mb-4">Pastikan alat dikembalikan dalam kondisi lengkap dan baik sebelum menyelesaikan pesanan.</p>
              <div className="mb-4">
                <label className="flex items-center justify-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={autoSendWa} onChange={(e) => setAutoSendWa(e.target.checked)} className="w-4 h-4 text-green-600 rounded focus:ring-green-500" />
                  <span className="text-sm text-green-800 font-medium">Kirim Nota Selesai otomatis via WhatsApp</span>
                </label>
              </div>
              <button 
                onClick={requestSignature}
                className={`w-full flex items-center justify-center gap-2 px-6 py-3.5 ${signatureUrl ? 'bg-green-100 text-green-700 hover:bg-green-200 border border-green-300' : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'} rounded-xl font-bold transition-colors shadow-sm text-lg mt-2 mb-4`}
              >
                <PenTool className="w-6 h-6" />
                {signatureUrl ? 'Tanda Tangan Diterima' : (isWaitingSignature ? 'Menunggu Tanda Tangan...' : 'Minta Tanda Tangan Pelanggan (Opsional)')}
              </button>
              <div className="flex flex-col gap-2">
                <button 
                  onClick={initiateCompleteOrder} 
                  disabled={isCompleting}
                  className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-bold py-3 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2"
                >
                  {isCompleting ? <RefreshCcw className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                  {isCompleting ? 'Memproses...' : 'Terima Alat & Pelunasan'}
                </button>
                <button 
                  onClick={async () => {
                    const result = await Swal.fire({
                      title: 'Terima Alat Tapi Belum Lunas?',
                      text: 'Barang/katalog akan dikembalikan ke status Tersedia, namun transaksi ini dicatat sebagai Belum Lunas (Tunggakan).',
                      icon: 'warning',
                      showCancelButton: true,
                      confirmButtonColor: '#d33',
                      cancelButtonColor: '#3085d6',
                      confirmButtonText: 'Ya, Terima Alat (Belum Lunas)',
                      cancelButtonText: 'Batal'
                    });
                    if (result.isConfirmed) {
                      setIsCompleting(true);
                      await completeOrder(selectedOrder, 'Tunggakan', '', 0, null, true, selectedOrder.paymentStatus || 'Belum Lunas');
                    }
                  }} 
                  disabled={isCompleting}
                  className="w-full bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-medium py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm"
                >
                  <AlertTriangle className="w-4 h-4" />
                  Terima Alat Saja (Belum Lunas / Tunggakan)
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm mt-4">
            <div>
              <p className="text-gray-500 font-medium">Waktu Ambil</p>
              <p className="font-semibold text-gray-900">{selectedOrder.startDate ? selectedOrder.startDate.replace('T', ' ') : '-'}</p>
            </div>
            <div>
              <p className="text-gray-500 font-medium">Batas Kembali</p>
              <p className="font-semibold text-gray-900">{selectedOrder.endDate ? selectedOrder.endDate.replace('T', ' ') : '-'}</p>
            </div>
            <div className="col-span-2">
              <p className="text-gray-500 font-medium">Alamat</p>
              <p className="font-semibold text-gray-900">{selectedOrder.address}</p>
            </div>
          </div>

          {selectedOrder.institution && (
            <div className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded-lg">
              <p className="text-xs text-blue-500 font-semibold uppercase mb-1">Instansi / Perusahaan</p>
              <p className="text-sm text-blue-900 font-medium">{selectedOrder.institution}</p>
            </div>
          )}

          {selectedOrder.notes && (
            <div className="bg-amber-50/50 p-4 rounded-lg border border-amber-200 mt-4">
              <p className="text-sm text-amber-800 font-bold mb-1">Catatan Internal</p>
              <p className="text-sm text-amber-900 whitespace-pre-wrap">{selectedOrder.notes}</p>
            </div>
          )}

          <OrderSummaryDetails order={selectedOrder} />
            
            <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-gray-100">
              <button
                onClick={() => setIsEditing(true)}
                className="col-span-2 bg-amber-100 hover:bg-amber-200 text-amber-700 font-bold py-2.5 rounded-lg transition-colors flex justify-center items-center gap-2 text-sm"
              >
                Edit Pesanan
              </button>
              <button
                onClick={async () => {
                  if (pickupInvoiceRef.current) {
                    Swal.fire({ title: 'Mendownload...', text: 'Membuat PDF Invoice Update', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
                    await pickupInvoiceRef.current.generateAndSend({
                      id: selectedOrder.id,
                      customer: selectedOrder.customer,
                      phone: selectedOrder.phone || '',
                      address: selectedOrder.address || '',
                      institution: selectedOrder.institution,
                      items: selectedOrder.items,
                      itemsJson: selectedOrder.itemsJson,
                      total: selectedOrder.total || '0',
                      paymentStatus: selectedOrder.paymentStatus,
                      dpNominal: Number(selectedOrder.dpNominal) || 0,
                      discountAmount: Number(selectedOrder.discountAmount) || 0,
                      startDate: selectedOrder.startDate,
                      endDate: selectedOrder.endDate,
                      photoKtp: selectedOrder.photoKtp,
                      photoCustomer: selectedOrder.photoCustomer,
                      transferUrl: selectedOrder.photoProofUrl,
                      gender: selectedOrder.gender || 'L',
                      paymentMethod: selectedOrder.paymentMethod || 'Cash',
                      signatureUrl: signatureUrl || selectedOrder.signatureUrl
                    }, true);
                    Swal.fire('Berhasil', 'Invoice Update berhasil didownload', 'success');
                  }
                }}
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-2.5 rounded-lg transition-colors flex justify-center items-center gap-2 text-sm"
              >
                Download Invoice Update
              </button>
              <button
                onClick={async () => {
                  if (pickupInvoiceRef.current) {
                    Swal.fire({ title: 'Mengirim WA...', text: 'Membuat ulang PDF dan mengirim ke pelanggan', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
                    const genResult = await pickupInvoiceRef.current.generateAndSend({
                      id: selectedOrder.id,
                      customer: selectedOrder.customer,
                      phone: selectedOrder.phone || '',
                      address: selectedOrder.address || '',
                      institution: selectedOrder.institution,
                      items: selectedOrder.items,
                      itemsJson: selectedOrder.itemsJson,
                      total: selectedOrder.total || '0',
                      paymentStatus: selectedOrder.paymentStatus,
                      dpNominal: Number(selectedOrder.dpNominal) || 0,
                      discountAmount: Number(selectedOrder.discountAmount) || 0,
                      startDate: selectedOrder.startDate,
                      endDate: selectedOrder.endDate,
                      photoKtp: selectedOrder.photoKtp,
                      photoCustomer: selectedOrder.photoCustomer,
                      transferUrl: selectedOrder.photoProofUrl,
                      gender: selectedOrder.gender || 'L',
                      paymentMethod: selectedOrder.paymentMethod || 'Cash',
                      signatureUrl: signatureUrl || selectedOrder.signatureUrl
                    }, false); // don't skip wa
                    if (genResult.waSent) {
                      Swal.fire('Berhasil', 'Invoice Update berhasil dikirim via WA', 'success');
                    } else {
                      Swal.fire('Gagal Kirim WA', genResult.waError || 'Invoice sudah diunduh, namun gagal dikirim ke WhatsApp.', 'warning');
                    }
                  }
                }}
                className="bg-sky-100 hover:bg-sky-200 text-sky-700 font-bold py-2.5 rounded-lg transition-colors flex justify-center items-center gap-2 text-sm"
              >
                <Send className="w-4 h-4" /> Kirim Invoice WA
              </button>
            </div>
        </div>
        ) : (
        <div className="p-6 space-y-6 overflow-y-auto">
          <div className="space-y-6">
            <div className="flex justify-center w-full">
              <div id="billing-capture-area" style={{ width: '384px', backgroundColor: '#f0f9ff' }} className="p-4">
                <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm w-full relative">
                  <div className="bg-sky-600 p-5 relative overflow-hidden text-center flex flex-col items-center justify-center">
                    <img src="/logo.png" alt="MM Tour and Travel Logo" className="h-12 relative z-10 brightness-0 invert opacity-90 object-contain drop-shadow-md" onError={(e) => e.currentTarget.style.display = 'none'} />
                    <h3 className="text-white font-black text-2xl tracking-wider mt-2 relative z-10 drop-shadow-md">MM TOUR AND TRAVEL</h3>
                    <p className="text-sky-100 text-[10px] uppercase font-bold tracking-widest relative z-10 mt-1 bg-sky-700/50 px-2 py-0.5 rounded">INVOICE TAGIHAN</p>
                  </div>
                  
                  <div className="p-6 relative bg-white">
                <div className="text-center mb-5">
                  <p className="text-gray-400 text-[11px] font-bold uppercase tracking-widest mb-1">Nomor Pesanan</p>
                  <p className="text-gray-800 font-bold text-lg">{selectedOrder.id}</p>
                </div>
                
                <div className="border-t border-dashed border-gray-200 my-4"></div>

                <div className="space-y-3 mb-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500 font-medium">Pelanggan</span>
                    <span className="text-gray-900 font-bold text-right truncate max-w-[160px]">{selectedOrder.customer}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm mt-3">
                    <span className="text-gray-500 font-medium">Subtotal</span>
                    <span className="text-gray-800 font-semibold">Rp {(Number(selectedOrder.total) + Number(selectedOrder.discountAmount || 0)).toLocaleString('id-ID')}</span>
                  </div>
                  {selectedOrder.discountAmount > 0 && (
                    <div className="flex justify-between items-center text-sm text-green-600">
                      <span className="font-medium">Diskon ({selectedOrder.voucherCode})</span>
                      <span className="font-semibold">- Rp {Number(selectedOrder.discountAmount).toLocaleString('id-ID')}</span>
                    </div>
                  )}
                  {Number(selectedOrder.dpNominal || 0) > 0 && selectedOrder.paymentStatus !== 'Lunas' && !(checkoutMode === 'pickup' && pickupPaymentStatus === 'DP') && (
                    <div className="flex justify-between items-center text-sm text-sky-600">
                      <span className="font-medium">Sudah Dibayar (DP)</span>
                      <span className="font-semibold">- Rp {Number(selectedOrder.dpNominal).toLocaleString('id-ID')}</span>
                    </div>
                  )}
                </div>
                
                <div className="border-t border-dashed border-gray-200 my-4"></div>
                
                <div className="bg-sky-50 p-4 rounded-xl border border-sky-100">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sky-900 uppercase text-xs">{(selectedOrder.paymentStatus === 'Lunas' && addedItemsTotal > 0) ? 'Sisa Tagihan Tambahan' : 'Total Ditagihkan'}</span>
                    <span className="font-black text-xl text-sky-600">Rp {(checkoutMode === 'pickup' && pickupPaymentStatus === 'DP') ? Number(dpInputAmount || 0).toLocaleString('id-ID') : (selectedOrder.paymentStatus === 'Lunas' ? Math.max(0, addedItemsTotal - Number(selectedOrder.dpNominal || 0)) : Math.max(0, Number(selectedOrder.total) - Number(selectedOrder.dpNominal || 0))).toLocaleString('id-ID')}</span>
                  </div>
                </div>
                
                <div className="mt-5 text-center">
                  <p className="text-[10px] text-gray-400 font-medium italic">Simpan bukti tagihan ini sebagai referensi pembayaran Anda.</p>
                  </div>
                </div>
              </div>
            </div>
            </div>            {selectedOrder.paymentStatus !== 'Lunas' && (
              <>
                <label className="block text-sm font-bold text-gray-700 mb-2">Metode Pembayaran</label>
                <select 
                  value={checkoutPaymentMethod} 
                  onChange={e => {
                    setCheckoutPaymentMethod(e.target.value);
                    setQrisUrl(null);
                  }} 
                  className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-gray-900 focus:outline-none focus:border-amber-500 font-medium mb-4"
                >
                  <option value="Cash">Cash</option>
                  <option value="Transfer">Transfer</option>
                  <option value="QRIS">QRIS</option>
                </select>
              </>
            )}

            {checkoutMode === 'pickup' && pickupPaymentStatus === 'DP' && (
              <div className="mb-4">
                <label className="block text-sm font-bold text-gray-700 mb-2">Nominal DP yang dibayarkan</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-medium">Rp</span>
                  <input 
                    type="number" 
                    value={dpInputAmount} 
                    onChange={e => {
                      setDpInputAmount(e.target.value === '' ? '' : Number(e.target.value));
                      if (checkoutPaymentMethod === 'QRIS') setQrisUrl(null); // Force QRIS reload on change
                    }} 
                    className="w-full bg-white border border-gray-300 rounded-lg pl-10 pr-4 py-2 text-gray-900 focus:outline-none focus:border-amber-500 font-medium" 
                    placeholder="Contoh: 50000" 
                  />
                </div>
              </div>
            )}

            {selectedOrder.paymentStatus !== 'Lunas' && checkoutPaymentMethod === 'QRIS' && (
              <div className="mb-4 flex flex-col items-center justify-center p-4 bg-white border border-gray-200 rounded-lg">
                {qrisLoading ? (
                  <div className="flex flex-col items-center py-4">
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
                      let nominal = selectedOrder.paymentStatus === 'Lunas' ? Math.max(0, addedItemsTotal - Number(selectedOrder.dpNominal || 0)) : Math.max(0, Number(selectedOrder.total) - Number(selectedOrder.dpNominal || 0));
                      if (checkoutMode === 'pickup' && pickupPaymentStatus === 'DP') {
                        if (!dpInputAmount || dpInputAmount <= 0) return Swal.fire('Error', 'Harap isi nominal DP', 'error');
                        nominal = dpInputAmount;
                      }
                      if (nominal > 0) generateQris(nominal);
                    }}
                    className="bg-sky-600 hover:bg-sky-700 text-white font-bold py-2 px-4 rounded-lg w-full transition-colors flex justify-center items-center gap-2 shadow-sm"
                  >
                    <RefreshCcw className="w-4 h-4" /> Generate QRIS
                  </button>
                )}
              </div>
            )}
            
            {checkoutPaymentMethod === 'Transfer' && (
              <div className="bg-white p-4 rounded-lg border border-gray-200 text-center mb-4 space-y-1">
                <p className="text-sm text-gray-500 font-medium">Transfer ke Rekening:</p>
                <p className="font-bold text-gray-900 text-lg">BCA 1801390523</p>
                <p className="font-medium text-gray-700 mb-2">a.n. Ananda Aldiansyah</p>
                <img src="/bca-logo.png" alt="BCA" className="h-8 mx-auto object-contain mt-2" />
              </div>
            )}
          </div>
            
            {checkoutPaymentMethod === 'Transfer' && (
              <div className="mb-4">
                <button 
                  onClick={sendBillingWA}
                  className="w-full mb-6 bg-[#25D366] hover:bg-[#128C7E] text-white font-bold py-3 px-4 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2"
                >
                  <Send className="w-5 h-5" /> Kirim Tagihan ke WA Pelanggan
                </button>
                <label className="block text-sm font-bold text-gray-700 mb-2">Bukti Pembayaran (Wajib)</label>
                <input 
                  type="file" 
                  accept="image/*"
                  capture="environment" 
                  className="hidden" 
                  id="camera-input-transfer"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => { setPhotoTransfer(reader.result as string); playBeep(); };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  id="gallery-input-transfer"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => { setPhotoTransfer(reader.result as string); playBeep(); };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
                <div className="flex flex-col gap-2">
                  <div className={`border border-dashed rounded-lg p-4 flex flex-col items-center justify-center text-center gap-2 transition-colors ${photoTransfer ? 'border-green-300 bg-green-50' : 'border-amber-300 bg-white'}`}>
                    {photoTransfer ? (
                      <><img src={photoTransfer} alt="Transfer" className="h-24 w-full rounded object-contain shadow-sm border border-gray-200 bg-white" /><span className="text-[10px] font-bold text-green-700 uppercase mt-2">Foto Siap</span></>
                    ) : (
                      <><Camera className="w-8 h-8 text-amber-400 mb-1" /><span className="text-sm font-medium text-amber-700">Bukti Pembayaran / Transfer</span></>
                    )}
                  </div>
                  <div className="flex gap-2">
                     <button onClick={() => setCaptureMode('transfer')} className="flex-1 text-sm bg-sky-100 text-sky-700 py-2 rounded-lg hover:bg-sky-200 font-medium flex items-center justify-center gap-2"><Camera className="w-4 h-4"/> Buka Kamera</button>
                     <button onClick={() => document.getElementById('gallery-input-transfer')?.click()} className="flex-1 text-sm bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200 font-medium flex items-center justify-center gap-2"><ImageIcon className="w-4 h-4"/> Pilih dari Galeri</button>
                  </div>
                </div>
              </div>
            )}
            
            <div className="flex flex-col sm:flex-row gap-2">
              <button onClick={() => setCheckoutStep(0)} className="flex-1 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-bold py-3 rounded-lg shadow-sm transition-colors">Kembali</button>
              {checkoutPaymentMethod === 'Transfer' && (
                <button 
                  onClick={() => confirmCheckout(false)} 
                  disabled={isCompleting || (!photoTransfer)}
                  className="flex-[2] bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold py-3 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2"
                >
                  {isCompleting ? <RefreshCcw className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                  {isCompleting ? 'Mengupload & Memproses...' : 'Selesaikan Pesanan'}
                </button>
              )}
              {checkoutPaymentMethod !== 'Transfer' && checkoutPaymentMethod !== 'QRIS' && (
                <button 
                  onClick={() => confirmCheckout(false)} 
                  disabled={isCompleting}
                  className="flex-[2] bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold py-3 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2"
                >
                  {isCompleting ? <RefreshCcw className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                  {isCompleting ? 'Memproses...' : 'Selesaikan Pesanan'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      
      {/* Hidden PDF Generators */}
      <ReturnReceiptGenerator ref={receiptRef} />
      <PickupInvoiceGenerator ref={pickupInvoiceRef} />
      
      {/* Edit Order Modal */}
      {isEditing && (
        <EditOrderModal
          order={selectedOrder}
          onClose={() => setIsEditing(false)}
          onSuccess={() => {
            setIsEditing(false);
            onRefresh();
            onClose();
          }}
        />
      )}
      
      {/* WEBCAM OVERLAY */}
      {captureMode && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg flex flex-col items-center">
            <div className="w-full flex justify-between items-center mb-4 px-2">
              <h3 className="text-white font-bold text-lg">
                Ambil Foto {captureMode === 'ktp' ? 'KTP/ID' : captureMode === 'customer' ? 'Setengah Badan' : 'Bukti Transfer'}
              </h3>
              <button onClick={() => setCaptureMode(null)} className="text-white/70 hover:text-white p-2">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="w-full aspect-video bg-gray-900 rounded-2xl overflow-hidden relative shadow-2xl border border-gray-800">
              <Webcam
                audio={false}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                videoConstraints={{ facingMode: 'environment' }}
                className="w-full h-full object-cover"
              />
              {/* Guides */}
              {captureMode === 'ktp' && (
                <div className="absolute inset-0 pointer-events-none border-[3px] border-dashed border-white/50 rounded-xl m-8"></div>
              )}
              {captureMode === 'customer' && (
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-48 h-64 border-[3px] border-dashed border-white/50 rounded-[100px]"></div>
                </div>
              )}
            </div>

            <button 
              onClick={capture}
              className="mt-8 w-16 h-16 bg-white rounded-full border-4 border-gray-400 hover:scale-105 active:scale-95 transition-transform flex items-center justify-center shadow-xl"
            >
              <div className="w-12 h-12 bg-white rounded-full border border-gray-200"></div>
            </button>
            <p className="text-white/60 text-sm mt-4">Pastikan gambar terlihat jelas dan terang</p>
          </div>
        </div>
      )}
    </div>
  );
}
