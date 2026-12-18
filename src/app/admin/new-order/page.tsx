'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import Webcam from 'react-webcam';
import { Camera, Plus, Trash2, Image as ImageIcon, FileText, RefreshCcw, Send, Search, X, PenTool } from 'lucide-react';

import { playBeep, playShutter, playSuccess } from '@/utils/sound';
import Swal from 'sweetalert2';
import { toJpeg, toPng } from 'html-to-image';
import jsPDF from 'jspdf';

type OrderItem = {
  id: string;
  catalogId?: string;
  name: string;
  pricePerDay: number | '';
  qty: number;
  isCustom: boolean;
  isOneTimeFee?: boolean;
};

type CatalogItem = {
  id: string;
  name: string;
  pricePerDay: number;
  category: string;
};

export default function NewOrderPage() {
  const [items, setItems] = useState<OrderItem[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  
  const [photoKtp, setPhotoKtp] = useState<string | null>(null);
  const [photoCustomer, setPhotoCustomer] = useState<string | null>(null);
  const [captureMode, setCaptureMode] = useState<'ktp' | 'customer' | 'transfer' | null>(null);
  
  const getLocalISO = () => {
    const now = new Date();
    return new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString().slice(0, 16);
  };

  const [customerInfo, setCustomerInfo] = useState({ 
    name: '', phone: '', gender: 'L', address: '', startDate: getLocalISO(), endDate: getLocalISO(), paymentStatus: 'Belum Lunas', dpNominal: 0, paymentMethod: 'Cash', notes: '', institution: '' 
  });
  const [autoSendWa, setAutoSendWa] = useState(true);
  const customerInfoRef = useRef(customerInfo);
  useEffect(() => { customerInfoRef.current = customerInfo; }, [customerInfo]);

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
            const Swal = (await import('sweetalert2')).default;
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
  
  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<{code: string, type: string, value: number} | null>(null);
  const [isVerifyingVoucher, setIsVerifyingVoucher] = useState(false);
  const [manualGrandTotal, setManualGrandTotal] = useState<number | null>(null);
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [invoiceId, setInvoiceId] = useState<string>(() => {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const unique = Math.floor(Date.now() / 1000).toString().slice(-4);
    const rand = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `RNT-${unique}${rand}-${yy}${mm}`;
  });
  const [invoiceQrCode, setInvoiceQrCode] = useState<string>('');

  useEffect(() => {
    if (invoiceId) {
      import('qrcode').then(QRCode => {
        const url = typeof window !== 'undefined' ? `${window.location.origin}/admin/active-rentals?orderId=${invoiceId}` : invoiceId;
        QRCode.default.toDataURL(url, { width: 120, margin: 1, color: { dark: '#000000', light: '#ffffff' } })
          .then(setInvoiceQrCode)
          .catch(console.error);
      });
    }
  }, [invoiceId]);
  
  // Payment Proof States
  const [isPaymentMode, setIsPaymentMode] = useState(false);
  const [photoTransfer, setPhotoTransfer] = useState<string | null>(null);
  const [isUploadingProof, setIsUploadingProof] = useState(false);
  
  // Signature States
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null);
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
            const Swal = (await import('sweetalert2')).default;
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
  

  // Dynamic QRIS states
  const [qrisUrl, setQrisUrl] = useState<string | null>(null);
  const [qrisLoading, setQrisLoading] = useState(false);
  const [midtransOrderId, setMidtransOrderId] = useState<string | null>(null);
  
  // Catalog Modal State
  const [isCatalogModalOpen, setIsCatalogModalOpen] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  
  const webcamRef = useRef<Webcam>(null);
  const invoiceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Fetch dynamic catalog
    const fetchCatalog = async () => {
      try {
        const res = await fetch('/api/catalog');
        const data = await res.json();
        if (data.success) {
          setCatalog(data.data);
        }
      } catch (err) {
        console.error("Gagal memuat katalog", err);
      } finally {
        setIsLoadingCatalog(false);
      }
    };
    fetchCatalog();
  }, []);

  const [isEditMode, setIsEditMode] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('edit=')) {
      const editId = new URLSearchParams(window.location.search).get('edit');
      if (editId) {
        setIsEditMode(true);
        setInvoiceId(editId);
        
        const storedOrder = localStorage.getItem('editOrder');
        if (storedOrder) {
          try {
            const order = JSON.parse(storedOrder);
            if (order.id === editId) {
              setCustomerInfo({
                name: order.customer,
                phone: order.phone,
                gender: order.gender || 'L',
                address: order.address,
                startDate: order.startDate && order.startDate !== '-' ? order.startDate.slice(0, 16) : getLocalISO(),
                endDate: order.endDate && order.endDate !== '-' ? order.endDate.slice(0, 16) : getLocalISO(),
                paymentStatus: order.paymentStatus || 'Belum Lunas',
                dpNominal: Number(order.dpNominal) || 0,
                paymentMethod: order.paymentMethod || 'Cash',
                notes: order.notes || '',
                institution: order.institution || ''
              });

              if (order.photoKtp && order.photoKtp !== 'Tidak Ada' && !order.photoKtp.startsWith('Gagal')) setPhotoKtp(order.photoKtp);
              if (order.photoCustomer && order.photoCustomer !== 'Tidak Ada' && !order.photoCustomer.startsWith('Gagal')) setPhotoCustomer(order.photoCustomer);
              
              if (order.itemsJson && order.itemsJson !== '[]') {
                try {
                  const parsedItems = JSON.parse(order.itemsJson);
                  if (Array.isArray(parsedItems) && parsedItems.length > 0) {
                    setItems(parsedItems);
                  }
                } catch (e) { console.error('Failed parsing items json', e) }
              }
            }
          } catch(e) { console.error(e) }
        }
      }
    }
  }, []);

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

  const addCatalogItem = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const catId = e.target.value;
    if (!catId) return;
    const item = catalog.find(i => i.id === catId);
    if (item) {
      const existingItemIndex = items.findIndex(i => i.catalogId === item.id);
      if (existingItemIndex !== -1) {
        const newItems = [...items];
        newItems[existingItemIndex].qty += 1;
        setItems(newItems);
      } else {
        setItems([...items, { id: Math.random().toString(), catalogId: item.id, name: item.name, pricePerDay: item.pricePerDay, qty: 1, isCustom: false }]);
      }
    }
  };

  const sendBillingWA = async () => {
    try {
      const el = document.getElementById('billing-capture-area');
      if (!el) return Swal.fire('Error', 'Elemen tagihan tidak ditemukan', 'error');
      
      Swal.fire({ title: 'Menyiapkan Tagihan...', text: 'Membuat gambar tagihan...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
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
      let formattedPhone = (customerInfo.phone || '').trim().replace(/\D/g, '');
      if (formattedPhone.startsWith('0')) formattedPhone = '62' + formattedPhone.substring(1);
        
        const nominal = (customerInfo.paymentStatus === 'DP' || customerInfo.paymentStatus === 'Booking') ? Number(customerInfo.dpNominal || 0) : Math.max(0, grandTotal);
        
        const message = `Halo *${customerInfo.name}*, berikut rincian tagihan pesanan alat Anda.\n\nSilakan lakukan transfer sebesar *Rp ${nominal.toLocaleString('id-ID')}* ke:\n🏦 *BCA 1801390523*\n👤 a.n. *Ananda Aldiansyah*\n\nMohon kirimkan bukti transfer/pembayaran jika sudah selesai. Terima kasih!`;
        
        formData.append('phone', formattedPhone);
        formData.append('message', message);
        formData.append('file', blob, `Tagihan_${formattedPhone}.jpg`);
        formData.append('filename', `Tagihan_${formattedPhone}.jpg`);
        
        Swal.fire({ title: 'Mengirim WA...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        const res = await fetch('/api/whatsapp', { method: 'POST', body: formData });
        const data = await res.json();
        
      if (data.success) {
        Swal.fire('Terkirim!', 'Informasi tagihan & rekening berhasil dikirim ke WhatsApp pelanggan.', 'success');
      } else {
        Swal.fire('Gagal', data.error || 'Gagal kirim WA', 'error');
      }
    } catch (e: any) {
      Swal.fire('Error', e.message, 'error');
    }
  };

  const addCustomItem = () => setItems([...items, { id: Math.random().toString(), name: 'Barang Custom', pricePerDay: '', qty: 1, isCustom: true }]);
  const updateItem = (id: string, field: keyof OrderItem, value: any) => setItems(items.map(i => i.id === id ? { ...i, [field]: value } : i));
  const removeItem = (id: string) => setItems(items.filter(i => i.id !== id));

  const totalPerDay = items.reduce((acc, item) => acc + (Number(item.pricePerDay) * item.qty), 0);
  
  // Calculate duration
  let durationDays = 1;
  if (customerInfo.startDate && customerInfo.endDate) {
    const start = new Date(customerInfo.startDate);
    const end = new Date(customerInfo.endDate);
    if (end > start) {
      const diffTime = end.getTime() - start.getTime();
      // Bagi dengan 24 jam lalu bulatkan ke atas. Minimal 1 hari.
      durationDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
    }
  }
  const baseTotal = totalPerDay * durationDays;
  let discountAmount = 0;
  
  if (appliedVoucher) {
    if (appliedVoucher.type === 'Persen') {
      discountAmount = baseTotal * (appliedVoucher.value / 100);
    } else {
      discountAmount = appliedVoucher.value;
    }
  }
  const calculatedGrandTotal = Math.max(0, baseTotal - discountAmount);
  const grandTotal = manualGrandTotal !== null ? manualGrandTotal : calculatedGrandTotal;

  // Use ref to keep latest state for callbacks (like polling)
  const orderStateRef = useRef({ items, photoKtp, photoCustomer, grandTotal, totalPerDay, discountAmount: 0, invoiceId, appliedVoucher, manualGrandTotal });
  useEffect(() => {
    let discount = 0;
    const base = totalPerDay * Math.max(1, Math.ceil((new Date(customerInfo.endDate || Date.now()).getTime() - new Date(customerInfo.startDate || Date.now()).getTime()) / (1000 * 60 * 60 * 24)));
    if (appliedVoucher) { discount = appliedVoucher.type === 'Persen' ? base * (appliedVoucher.value / 100) : appliedVoucher.value; }
    orderStateRef.current = { items, photoKtp, photoCustomer, grandTotal, totalPerDay, discountAmount: discount, invoiceId, appliedVoucher, manualGrandTotal };
  }, [items, photoKtp, photoCustomer, grandTotal, totalPerDay, invoiceId, appliedVoucher, customerInfo.startDate, customerInfo.endDate, manualGrandTotal]);

  const applyVoucher = async () => {
    if (!voucherCode.trim()) return;
    setIsVerifyingVoucher(true);
    try {
      const res = await fetch('/api/vouchers');
      const result = await res.json();
      if (result.success) {
        const voucher = result.data.find((v: any) => v.code === voucherCode.toUpperCase());
        if (voucher) {
          setAppliedVoucher(voucher);
          Swal.fire('Voucher Diterapkan', `Diskon ${voucher.type === 'Persen' ? voucher.value + '%' : 'Rp' + voucher.value.toLocaleString('id-ID')} berhasil dipasang!`, 'success');
        } else {
          setAppliedVoucher(null);
          Swal.fire('Voucher Tidak Valid', 'Kode voucher tidak ditemukan atau tidak aktif.', 'error');
        }
      } else {
        throw new Error(result.error);
      }
    } catch (err: any) {
      Swal.fire('Gagal', 'Terjadi kesalahan saat memverifikasi voucher.', 'error');
    } finally {
      setIsVerifyingVoucher(false);
    }
  };

  // Reset QRIS if payment method changes
  useEffect(() => {
    if (customerInfo.paymentMethod !== 'QRIS') {
      setQrisUrl(null);
      setMidtransOrderId(null);
    }
  }, [customerInfo.paymentMethod]);

  // Generate QRIS only when payment modal is open (isPaymentMode=true)
  useEffect(() => {
    if (!isPaymentMode) return;
    if (customerInfo.paymentMethod !== 'QRIS') return;
    if (qrisUrl) return; // already have a QR code

    const needsPayment = customerInfo.paymentStatus === 'Lunas' || customerInfo.paymentStatus === 'DP' || (customerInfo.paymentStatus === 'Booking' && Number(customerInfo.dpNominal) > 0);
    if (!needsPayment) return;

    const nominal = (customerInfo.paymentStatus === 'DP' || customerInfo.paymentStatus === 'Booking') ? Number(customerInfo.dpNominal) : grandTotal;
    if (nominal <= 0) return;

    // Reset previous failure state and regenerate
    const timer = setTimeout(() => {
      generateQris(Math.round(nominal));
    }, 300);
    return () => clearTimeout(timer);
  }, [isPaymentMode, customerInfo.paymentMethod, customerInfo.paymentStatus, qrisUrl, grandTotal, customerInfo.dpNominal]);

  const generateQris = async (nominal: number) => {
    setQrisLoading(true);
    try {
      const res = await fetch('/api/payment/qris', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: invoiceId,
          grossAmount: nominal,
          customerName: customerInfo.name,
          customerPhone: customerInfo.phone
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
              confirmPayment();
            });
          }
        } catch (e) {
          console.error('Polling error', e);
        }
      }, 5000); // Check every 5 seconds
    }
    return () => clearInterval(interval);
  }, [qrisUrl, midtransOrderId]);

  const generatePDFAndSave = async () => {
    
    // Form Validation
    if (!customerInfo.name.trim()) return Swal.fire('Data Tidak Lengkap', 'Nama Pelanggan harus diisi!', 'warning');
    if (!customerInfo.phone.trim()) return Swal.fire('Data Tidak Lengkap', 'Nomor HP harus diisi!', 'warning');
    if (!customerInfo.address.trim()) return Swal.fire('Data Tidak Lengkap', 'Alamat harus diisi!', 'warning');
    if (!customerInfo.startDate || !customerInfo.endDate) return Swal.fire('Data Tidak Lengkap', 'Pilih tanggal sewa dan kembali terlebih dahulu!', 'warning');
    if (items.length === 0) return Swal.fire('Data Tidak Lengkap', 'Pilih minimal 1 barang yang disewa!', 'warning');

    // Time Logic Validation
    const startDateTime = new Date(customerInfo.startDate);
    const diffHours = (startDateTime.getTime() - new Date().getTime()) / (1000 * 60 * 60);
    const isFutureBooking = diffHours > 1;

    if (customerInfo.paymentStatus !== 'Booking') {
      if (!photoKtp || !photoCustomer) {
        return Swal.fire('Wajib Foto', 'Untuk pesanan dengan status Lunas, DP, atau Belum Lunas (aktif), Foto KTP dan Foto Setengah Badan WAJIB diisi!', 'warning');
      }
    }

    const isPaying = customerInfo.paymentStatus === 'DP' || customerInfo.paymentStatus === 'Lunas' || (customerInfo.paymentStatus === 'Booking' && customerInfo.dpNominal > 0);
    if (isPaying && (customerInfo.paymentMethod === 'Transfer' || customerInfo.paymentMethod === 'QRIS')) {
      // Reset QRIS state so it can be freshly generated when modal opens
      setQrisUrl(null);
      setMidtransOrderId(null);
      setIsPaymentMode(true);
      return;
    }

    processOrder(null);
  };

  const processOrder = async (proofUrl: string | null) => {
    const currentCustomerInfo = customerInfoRef.current;
    const currentState = orderStateRef.current;
    setIsGenerating(true);
    
    try {
      // 1. Save to Google Sheets
      const res = await fetch('/api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerInfo: currentCustomerInfo,
          items: currentState.items,
          totalPerDay: currentState.totalPerDay,
          discountAmount: currentState.discountAmount,
          grandTotal: currentState.grandTotal,
          voucherCode: currentState.appliedVoucher?.code || '',
          startDate: currentCustomerInfo.startDate,
          endDate: currentCustomerInfo.endDate,
          photoKtp: currentState.photoKtp,
          photoCustomer: currentState.photoCustomer,
          paymentStatus: currentCustomerInfo.paymentStatus,
          photoProofUrl: proofUrl,
          notes: currentCustomerInfo.notes,
          orderId: currentState.invoiceId,
          isEditMode,
          signatureUrl // Include signature URL in payload
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan ke database');
      
      const generatedOrderId = data.orderId;
      setInvoiceId(generatedOrderId);

      // Tunggu hingga template invoice benar-benar ter-render di DOM.
      const waitForElement = async (id: string, timeoutMs = 5000): Promise<HTMLElement | null> => {
        const started = Date.now();
        while (Date.now() - started < timeoutMs) {
          const el = document.getElementById(id);
          if (el) return el;
          await new Promise(r => setTimeout(r, 100));
        }
        return null;
      };

      const page1 = await waitForElement('invoice-page-1');
      await new Promise(r => setTimeout(r, 300)); // beri waktu gambar/QR termuat

      const safeName = (currentCustomerInfo.name || 'Customer').replace(/[\\/:*?"<>|]/g, '_');

      let waBlob: Blob | null = null;
      let waFilename = `${generatedOrderId}_Invoice_MMTourandTravel_${safeName}.pdf`;

      // --- Generate PDF (error di sini TIDAK boleh menghapus/menggagalkan order) ---
      try {
        const page2 = document.getElementById('invoice-page-2') as HTMLElement;
        const page3 = document.getElementById('invoice-page-3') as HTMLElement;
        const page4 = document.getElementById('invoice-page-4') as HTMLElement;

        if (!page1) throw new Error('Template invoice tidak ditemukan.');

        const imgData1 = await toJpeg(page1, { pixelRatio: 2, backgroundColor: '#ffffff', quality: 0.8, cacheBust: true });
        const imgData2 = page2 ? await toJpeg(page2, { pixelRatio: 2, backgroundColor: '#ffffff', quality: 0.8, cacheBust: true }) : null;
        const imgData3 = page3 ? await toJpeg(page3, { pixelRatio: 2, backgroundColor: '#ffffff', quality: 0.8, cacheBust: true }) : null;
        const imgData4 = page4 ? await toJpeg(page4, { pixelRatio: 2, backgroundColor: '#ffffff', quality: 0.8, cacheBust: true }) : null;

        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const pdfWidth = pdf.internal.pageSize.getWidth();

        // Page 1
        const imgProps1 = pdf.getImageProperties(imgData1);
        const pdfHeight1 = (imgProps1.height * pdfWidth) / imgProps1.width;
        pdf.addImage(imgData1, 'JPEG', 0, 0, pdfWidth, pdfHeight1);

        // Page 1 Continuations (Dynamic)
        let contIndex = 0;
        while (true) {
          const contPage = document.getElementById(`invoice-page-1-cont-${contIndex}`);
          if (!contPage) break;
          const contImgData = await toJpeg(contPage, { pixelRatio: 2, backgroundColor: '#ffffff', quality: 0.8, cacheBust: true });
          pdf.addPage();
          const contImgProps = pdf.getImageProperties(contImgData);
          const contPdfHeight = (contImgProps.height * pdfWidth) / contImgProps.width;
          pdf.addImage(contImgData, 'JPEG', 0, 0, pdfWidth, contPdfHeight);
          contIndex++;
        }

        // Page 2
        if (imgData2) {
          pdf.addPage();
          const imgProps2 = pdf.getImageProperties(imgData2);
          const pdfHeight2 = (imgProps2.height * pdfWidth) / imgProps2.width;
          pdf.addImage(imgData2, 'JPEG', 0, 0, pdfWidth, pdfHeight2);
        }

        // Page 3 (S&K)
        if (imgData3) {
          pdf.addPage();
          const imgProps3 = pdf.getImageProperties(imgData3);
          const pdfHeight3 = (imgProps3.height * pdfWidth) / imgProps3.width;
          pdf.addImage(imgData3, 'JPEG', 0, 0, pdfWidth, pdfHeight3);
        }

        // Page 4 (Transfer Proof)
        if (imgData4) {
          pdf.addPage();
          const imgProps4 = pdf.getImageProperties(imgData4);
          const pdfHeight4 = (imgProps4.height * pdfWidth) / imgProps4.width;
          pdf.addImage(imgData4, 'JPEG', 0, 0, pdfWidth, pdfHeight4);
        }

        pdf.save(waFilename);
        waBlob = pdf.output('blob');
      } catch (pdfError: any) {
        console.error('Gagal membuat PDF invoice:', pdfError);
        await Swal.fire(
          'Pesanan Tersimpan',
          'Pesanan berhasil disimpan, namun nota PDF gagal dibuat: ' +
            (pdfError?.message || 'kesalahan tidak diketahui') +
            '. Anda tetap bisa mengunduh/mengirim nota dari halaman Riwayat.',
          'warning'
        );
        waBlob = null;
      }

      const isBooking = currentCustomerInfo.paymentStatus === 'Booking' || currentCustomerInfo.paymentStatus === 'DP';
      const orderMessage = isBooking
        ? `Pesanan Booking (Tgl Ambil: ${currentCustomerInfo.startDate ? currentCustomerInfo.startDate.replace('T', ' ') : '-'})`
        : `Pesanan Langsung Ambil`;

      const message = `Halo ${currentCustomerInfo.name}, terima kasih telah menyewa alat di MM Tour and Travel (Order: *${generatedOrderId}*).\n\nStatus: *${currentCustomerInfo.paymentStatus}*\nTipe Pesanan: *${orderMessage}*\n\nBerikut kami lampirkan Invoice Pesanan Anda.`;

      // --- Kirim WhatsApp (error dikirim sebagai warning, order tetap sukses) ---
      if (waBlob && autoSendWa && currentCustomerInfo.phone.trim()) {
        let formattedPhone = currentCustomerInfo.phone.trim().replace(/\D/g, '');
        if (formattedPhone.startsWith('0')) {
          formattedPhone = '62' + formattedPhone.substring(1);
        } else if (formattedPhone.startsWith('8')) {
          formattedPhone = '62' + formattedPhone;
        }

        try {
          const formData = new FormData();
          formData.append('phone', formattedPhone);
          formData.append('orderId', generatedOrderId);
          formData.append('message', message);
          formData.append('file', waBlob, waFilename);
          formData.append('filename', waFilename);

          const waRes = await fetch('/api/whatsapp', {
            method: 'POST',
            body: formData
          });

          let waData: any = null;
          try {
            waData = await waRes.json();
          } catch {
            waData = { success: false, error: `Respons server tidak valid (HTTP ${waRes.status}).` };
          }

          if (!waData?.success) {
            await Swal.fire('Pesanan Tersimpan', 'Pesanan berhasil dibuat, namun nota gagal dikirim ke WhatsApp: ' + (waData?.error || 'kesalahan tidak diketahui') + '\n\nAnda bisa mengirim ulang nota dari halaman Riwayat / Detail Pesanan.', 'warning');
          } else {
            await Swal.fire('Berhasil!', 'Berhasil mengirim nota dan menambahkan pesanan', 'success');
          }
        } catch (waError: any) {
          console.error('Gagal kirim WA:', waError);
          await Swal.fire('Pesanan Tersimpan', 'Pesanan berhasil dibuat, namun nota gagal dikirim ke WhatsApp: ' + (waError?.message || 'jaringan bermasalah') + '\n\nAnda bisa mengirim ulang nota dari halaman Riwayat / Detail Pesanan.', 'warning');
        }
      } else if (!waBlob) {
        // Sudah ditampilkan warning PDF di atas.
      } else {
        await Swal.fire('Berhasil!', 'Pesanan berhasil ditambahkan', 'success');
      }
      
      // Reset form
      setCustomerInfo({ name: '', phone: '', gender: 'L', address: '', startDate: getLocalISO(), endDate: getLocalISO(), paymentStatus: 'Belum Lunas', dpNominal: 0, paymentMethod: 'Cash', notes: '', institution: '' });
      setItems([]);
      setAppliedVoucher(null);
      setVoucherCode('');
      setManualGrandTotal(null);
      setPhotoKtp(null);
      setPhotoCustomer(null);
      setPhotoTransfer(null);
      setQrisUrl(null);
      setSignatureUrl(null);
      setSignatureSessionId(null);
      setIsWaitingSignature(false);
      
      if (!isEditMode) {
        setInvoiceId(`RNT-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`);
      }
      
    } catch (error: any) {
      console.error('Error processing order:', error);
      let errMsg = 'Gagal memproses pesanan';
      if (error?.message) {
        errMsg = error.message;
      } else if (typeof error === 'string') {
        errMsg = error;
      } else if (error && error.type === 'error' && error.target) {
        errMsg = 'Gagal memuat gambar (CORS/Network Error pada komponen PDF).';
      }
      Swal.fire('Terjadi Kesalahan', errMsg, 'error');
    } finally {
      setIsGenerating(false);
      setIsPaymentMode(false);
      setIsUploadingProof(false);
    }
  };

  const requestSignature = async () => {
    const sId = invoiceId || `TEMP_${Date.now()}`;
    setSignatureSessionId(sId);
    setIsWaitingSignature(true);
    const signUrl = `${window.location.origin}/admin/sign?sessionId=${sId}`;
    
    try {
      const QRCode = (await import('qrcode')).default;
      const qrDataUrl = await QRCode.toDataURL(signUrl, { width: 250, margin: 1, color: { dark: '#0284c7', light: '#ffffff' } });
      
      const Swal = (await import('sweetalert2')).default;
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
      setIsWaitingSignature(false);
    }
  };

  const confirmPayment = async () => {
    if (!photoTransfer && customerInfo.paymentMethod === 'Transfer') return Swal.fire('Wajib Foto', 'Silakan foto bukti transfer terlebih dahulu!', 'warning');
    setIsUploadingProof(true);
    try {
      let proofUrl = null;
      if (photoTransfer) {
        // Upload to ImgBB
        const formData = new FormData();
        formData.append('image', photoTransfer.split(',')[1]); // Base64 data
        formData.append('key', '1c9e7b563358326b0c85f7adf48a0438'); // API Key

        const uploadRes = await fetch('https://api.imgbb.com/1/upload', {
          method: 'POST',
          body: formData,
        });
        
        const uploadData = await uploadRes.json();
        if (!uploadData.success) throw new Error('Gagal upload bukti pembayaran');
        proofUrl = uploadData.data.url;
      }
      
      await processOrder(proofUrl);
    } catch (e: any) {
      Swal.fire('Error', e.message, 'error');
      setIsUploadingProof(false);
    }
  };

  const getPaymentColor = (status: string) => {
    if (status === 'Lunas') return '#16a34a'; // Green
    if (status === 'DP') return '#ca8a04'; // Yellow/Orange
    return '#dc2626'; // Red
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <header className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pesanan Baru</h1>
          <p className="text-gray-500 text-sm mt-1">Input data penyewa, pilih alat, dan simpan ke database.</p>
        </div>
        <img src="/logo.png" alt="MM Tour and Travel Logo" className="h-16 object-contain" onError={(e) => e.currentTarget.style.display = 'none'} />
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Left Column */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 border-b border-gray-100 pb-2">Jadwal Sewa & Pembayaran</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal Ambil</label>
                <input type="datetime-local" value={customerInfo.startDate} onChange={e => setCustomerInfo({...customerInfo, startDate: e.target.value})} className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal Kembali</label>
                <input type="datetime-local" value={customerInfo.endDate} onChange={e => setCustomerInfo({...customerInfo, endDate: e.target.value})} className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status Pembayaran</label>
              <select value={customerInfo.paymentStatus} onChange={e => setCustomerInfo({...customerInfo, paymentStatus: e.target.value})} className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500">
                <option value="Booking">Booking</option>
                <option value="Belum Lunas">Belum Bayar / Belum Lunas</option>
                <option value="DP">DP (Down Payment)</option>
                <option value="Lunas">Lunas</option>
              </select>
            </div>
            
            {(customerInfo.paymentStatus === 'Booking' || customerInfo.paymentStatus === 'DP' || customerInfo.paymentStatus === 'Lunas') && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Metode Bayar {customerInfo.paymentStatus === 'Booking' ? '(Opsional)' : ''}</label>
                    <select value={customerInfo.paymentMethod} onChange={e => setCustomerInfo({...customerInfo, paymentMethod: e.target.value})} className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500">
                      <option value="Cash">Cash</option>
                      <option value="Transfer">Transfer</option>
                      <option value="QRIS">QRIS</option>
                    </select>
                  </div>
                  {(customerInfo.paymentStatus === 'DP' || customerInfo.paymentStatus === 'Booking') && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nominal DP {customerInfo.paymentStatus === 'Booking' ? '(Isi 0 jika tidak DP)' : ''}</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">Rp</span>
                        <input type="number" value={customerInfo.dpNominal || ''} onChange={e => setCustomerInfo({...customerInfo, dpNominal: Number(e.target.value)})} className="w-full bg-white border border-gray-300 rounded-lg pl-9 pr-4 py-2 text-gray-900 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500" placeholder="0" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 border-b border-gray-100 pb-2">Data Pelanggan</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nama Lengkap</label>
                  <input type="text" value={customerInfo.name} onChange={e => setCustomerInfo({...customerInfo, name: e.target.value})} className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:border-sky-500" placeholder="Masukkan nama..." />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Instansi / Perusahaan (Opsional)</label>
                  <input type="text" value={customerInfo.institution} onChange={e => setCustomerInfo({...customerInfo, institution: e.target.value})} className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:border-sky-500" placeholder="Kosongkan jika pribadi..." />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nomor HP / WA</label>
                  <input type="text" value={customerInfo.phone} onChange={e => setCustomerInfo({...customerInfo, phone: e.target.value})} className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:border-sky-500" placeholder="08..." />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Jenis Kelamin</label>
                  <select value={customerInfo.gender} onChange={e => setCustomerInfo({...customerInfo, gender: e.target.value})} className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:border-sky-500">
                    <option value="L">Laki-laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Alamat</label>
                <textarea value={customerInfo.address} onChange={e => setCustomerInfo({...customerInfo, address: e.target.value})} className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:border-sky-500" rows={3} placeholder="Alamat lengkap..."></textarea>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 border-b border-gray-100 pb-2">Verifikasi Identitas</h2>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <div className="border border-gray-300 border-dashed rounded-lg p-4 flex flex-col items-center justify-center text-center gap-2 bg-gray-50/50">
                  {photoKtp ? <img src={photoKtp} alt="KTP" className="h-24 w-full rounded object-cover shadow-sm border border-gray-200" /> : <><ImageIcon className="w-8 h-8 text-gray-400" /><span className="text-sm font-medium text-gray-600">Foto KTP/ID</span></>}
                </div>
                <div className="flex gap-1">
                   <button onClick={() => setCaptureMode('ktp')} className="flex-1 text-[10px] bg-sky-100 text-sky-700 py-2 rounded hover:bg-sky-200 font-medium flex items-center justify-center gap-1"><Camera className="w-3 h-3"/> Kamera</button>
                   <button onClick={() => document.getElementById('gallery-input-ktp')?.click()} className="flex-1 text-[10px] bg-gray-100 text-gray-700 py-2 rounded hover:bg-gray-200 font-medium flex items-center justify-center gap-1"><ImageIcon className="w-3 h-3"/> Galeri</button>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <div className="border border-gray-300 border-dashed rounded-lg p-4 flex flex-col items-center justify-center text-center gap-2 bg-gray-50/50">
                  {photoCustomer ? <img src={photoCustomer} alt="Customer" className="h-24 w-full rounded object-cover shadow-sm border border-gray-200" /> : <><Camera className="w-8 h-8 text-gray-400" /><span className="text-sm font-medium text-gray-600">Foto Setengah Badan</span></>}
                </div>
                <div className="flex gap-1">
                   <button onClick={() => setCaptureMode('customer')} className="flex-1 text-[10px] bg-sky-100 text-sky-700 py-2 rounded hover:bg-sky-200 font-medium flex items-center justify-center gap-1"><Camera className="w-3 h-3"/> Kamera</button>
                   <button onClick={() => document.getElementById('gallery-input-customer')?.click()} className="flex-1 text-[10px] bg-gray-100 text-gray-700 py-2 rounded hover:bg-gray-200 font-medium flex items-center justify-center gap-1"><ImageIcon className="w-3 h-3"/> Galeri</button>
                </div>
              </div>
            </div>
            
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Catatan Internal (Tidak Tampil di Nota)</label>
              <textarea 
                value={customerInfo.notes} 
                onChange={(e) => setCustomerInfo({...customerInfo, notes: e.target.value})} 
                className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-sky-500 min-h-[80px]" 
                placeholder="Contoh: Titip KTP di laci, atau info penting lainnya..." 
              />
            </div>
            
            <p className="text-xs text-gray-500 mt-4 text-center">Jika status pesanan adalah Booking (diambil nanti), foto boleh dikosongkan terlebih dahulu dan difoto saat pelanggan mengambil alat.</p>
          </div>
        </div>

        {/* Right Column: Order Items */}
        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm flex flex-col">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-3 mb-4 border-b border-gray-100 pb-3">
            <h2 className="text-lg font-semibold text-gray-900 shrink-0">Daftar Sewa</h2>
            <div className="flex gap-2 w-full sm:w-auto overflow-hidden">
              <button onClick={() => setIsCatalogModalOpen(true)} disabled={isLoadingCatalog} className="flex-1 sm:w-48 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors shadow-sm flex items-center justify-center gap-2">
                <Search className="w-4 h-4 text-gray-400" />
                {isLoadingCatalog ? 'Memuat Katalog...' : 'Cari di Katalog'}
              </button>
              <button onClick={addCustomItem} className="shrink-0 flex items-center gap-1 bg-white border border-gray-300 hover:bg-gray-50 px-3 py-1.5 rounded-lg text-sm font-medium text-gray-700 transition-colors shadow-sm">
                <Plus className="w-4 h-4" /> Custom
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto pr-2">
            {items.length === 0 ? (
              <div className="text-center text-gray-400 py-10 text-sm">Belum ada barang yang ditambahkan.</div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="bg-gray-50 border border-gray-200 rounded-lg p-3 flex flex-col gap-3">
                  <div className="flex justify-between items-start gap-2">
                    {item.isCustom ? (
                      <input type="text" value={item.name} onChange={(e) => updateItem(item.id, 'name', e.target.value)} className="bg-white border border-gray-300 rounded px-2 py-1 flex-1 text-sm text-gray-900 font-medium" placeholder="Nama Barang..." />
                    ) : (
                      <div className="flex-1 font-medium text-gray-900">{item.name}</div>
                    )}
                    <button onClick={() => removeItem(item.id)} className="text-red-500 hover:text-red-600 p-1 bg-white rounded shadow-sm border border-gray-200">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex gap-3 items-center">
                    <div className="flex-1 flex items-center gap-2">
                      <span className="text-xs text-gray-500">Rp/Hari</span>
                      <input type="number" value={item.pricePerDay} onChange={(e) => updateItem(item.id, 'pricePerDay', e.target.value === '' ? '' : Number(e.target.value))} className={`bg-white border ${item.isCustom ? 'border-gray-300' : 'border-transparent hover:border-gray-300'} rounded px-2 py-1 w-full text-sm text-gray-900`} />
                    </div>
                    <div className="w-24 flex items-center gap-2">
                      <span className="text-xs text-gray-500">Qty</span>
                      <input type="number" value={item.qty} min="1" onChange={(e) => updateItem(item.id, 'qty', Number(e.target.value))} className="bg-white border border-gray-300 rounded px-2 py-1 w-full text-sm text-gray-900 text-center" />
                    </div>
                  </div>
                  {item.isCustom && (
                    <div className="flex items-center gap-2 mt-2">
                      <input 
                        type="checkbox" 
                        checked={item.isOneTimeFee} 
                        onChange={(e) => updateItem(item.id, 'isOneTimeFee', e.target.checked)}
                        className="w-4 h-4 text-sky-600 rounded border-gray-300 focus:ring-sky-500"
                      />
                      <label className="text-xs text-gray-600 font-medium cursor-pointer" onClick={() => updateItem(item.id, 'isOneTimeFee', !item.isOneTimeFee)}>
                        Biaya Sekali Saja (Tidak dikali jumlah hari)
                      </label>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="mt-4 pt-4 border-t border-gray-200 space-y-3">
            <div className="flex gap-2">
              <input type="text" value={voucherCode} onChange={(e) => setVoucherCode(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !isVerifyingVoucher && voucherCode) applyVoucher(); }} placeholder="Kode Voucher" className="flex-1 min-w-0 bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-900 focus:outline-none focus:border-sky-500 uppercase" />
              <button onClick={applyVoucher} disabled={isVerifyingVoucher || !voucherCode} className="shrink-0 whitespace-nowrap px-4 py-2 bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-700 font-medium rounded-lg text-sm transition-colors disabled:opacity-50">Terapkan</button>
            </div>
            {appliedVoucher && (
              <div className="flex justify-between items-center text-green-600 text-sm bg-green-50 p-2 rounded-lg border border-green-100">
                <span>Voucher {appliedVoucher.code}</span>
                <span>-{appliedVoucher.type === 'Persen' ? appliedVoucher.value + '%' : 'Rp' + appliedVoucher.value.toLocaleString('id-ID')}</span>
              </div>
            )}
            
            <div className="flex justify-between items-center text-gray-500 text-sm pt-2">
              <span>Durasi Sewa</span>
              <span>{durationDays} Hari</span>
            </div>
            {appliedVoucher && (
              <div className="flex justify-between items-center text-gray-500 text-sm">
                <span>Subtotal</span>
                <span>Rp {baseTotal.toLocaleString('id-ID')}</span>
              </div>
            )}
            <div className="flex justify-between items-center mb-6">
              <span className="text-gray-600 font-medium">Grand Total</span>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold text-sky-700">Rp</span>
                <input 
                  type="number" 
                  value={grandTotal} 
                  onChange={(e) => setManualGrandTotal(e.target.value === '' ? null : Number(e.target.value))}
                  className="text-2xl font-bold text-sky-700 bg-transparent text-right border-b-2 border-transparent hover:border-gray-200 focus:border-sky-300 focus:outline-none w-40 p-0"
                />
              </div>
            </div>
            <div className="flex items-center gap-2 mb-2 mt-4">
              <input
                type="checkbox"
                id="autoSendWaProcess"
                checked={autoSendWa}
                onChange={(e) => setAutoSendWa(e.target.checked)}
                className="w-4 h-4 text-sky-600 border-gray-300 rounded focus:ring-sky-500"
              />
              <label htmlFor="autoSendWaProcess" className="text-sm font-medium text-gray-700 cursor-pointer">
                Kirim Nota via WhatsApp (Otomatis)
              </label>
            </div>
            
            <button 
              onClick={requestSignature}
              className={`w-full flex items-center justify-center gap-2 px-6 py-3.5 ${signatureUrl ? 'bg-green-100 text-green-700 hover:bg-green-200 border border-green-300' : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'} rounded-xl font-bold transition-colors shadow-sm text-lg mt-2 mb-2`}
            >
              <PenTool className="w-6 h-6" />
              {signatureUrl ? 'Tanda Tangan Diterima' : (isWaitingSignature ? 'Menunggu Tanda Tangan...' : 'Minta Tanda Tangan Pelanggan (Opsional)')}
            </button>
            <button onClick={generatePDFAndSave} disabled={isGenerating || items.length === 0} className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white rounded-xl font-bold transition-colors shadow-sm text-lg mt-2">
              <FileText className="w-6 h-6" />
              {isGenerating ? 'Memproses Pesanan...' : 'Proses Pesanan & Buat PDF'}
            </button>
          </div>
        </div>

      </div>

      {isPaymentMode && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 shrink-0">
              <h2 className="text-lg font-semibold text-gray-900">Pembayaran</h2>
              <button onClick={() => setIsPaymentMode(false)} className="text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-100 transition-colors">
                <span className="text-xl leading-none">&times;</span>
              </button>
            </div>
            
            <div className="p-6 space-y-6 overflow-y-auto">
              <div className="bg-sky-50 border border-sky-200 rounded-xl p-5 shadow-inner">
                <div id="billing-capture-area" className="space-y-4 pb-2">
                  <h3 className="text-sky-900 font-bold mb-3 flex items-center gap-2">Konfirmasi {customerInfo.paymentMethod}</h3>
                  
                  <div className="mb-4">
                    <div className="flex justify-between text-sm text-sky-800 mb-2">
                      <span>Jumlah yang harus dibayar:</span>
                      <span className="font-bold text-lg">Rp {((customerInfo.paymentStatus === 'DP' || customerInfo.paymentStatus === 'Booking') ? customerInfo.dpNominal : Math.max(0, grandTotal)).toLocaleString('id-ID')}</span>
                    </div>
                  </div>

                  {customerInfo.paymentMethod === 'QRIS' && (
                    <div className="bg-white p-4 rounded-lg border border-sky-200 text-center mb-4">
                      {qrisLoading ? (
                        <div className="flex flex-col items-center justify-center h-48 bg-gray-50 rounded-lg border border-gray-100">
                          <RefreshCcw className="w-8 h-8 animate-spin text-sky-500 mb-2" />
                          <p className="text-sm text-gray-500 font-medium">Memuat QRIS Midtrans...</p>
                        </div>
                      ) : qrisUrl ? (
                        <>
                          <img src="/qris-logo.png" alt="QRIS" className="h-6 mx-auto mb-2 object-contain" />
                          <img src={qrisUrl} alt="QRIS" className="w-48 h-48 object-contain mx-auto border border-gray-100 rounded-lg" onError={(e) => e.currentTarget.style.display = 'none'} />
                          <div className="flex items-center justify-center gap-2 mt-3 text-sky-600">
                            <RefreshCcw className="w-4 h-4 animate-spin" />
                            <span className="text-xs font-bold">Menunggu Pembayaran...</span>
                          </div>
                        </>
                      ) : (
                        <p className="text-sm text-red-500 font-medium py-10">
                          {(((customerInfo.paymentStatus === 'DP' || customerInfo.paymentStatus === 'Booking') ? Number(customerInfo.dpNominal) : grandTotal) <= 0) 
                            ? 'Nominal transaksi Rp 0. Masukkan alat / nominal DP terlebih dahulu.' 
                            : 'Gagal memuat QRIS.'}
                        </p>
                      )}
                      <p className="text-[10px] text-gray-400 mt-2">Scan QRIS menggunakan Mobile Banking atau e-Wallet.</p>
                    </div>
                  )}
                  
                  {customerInfo.paymentMethod === 'Transfer' && (
                    <div className="bg-white p-4 rounded-lg border border-sky-200 text-center mb-4 space-y-1">
                      <p className="text-sm text-gray-500 font-medium">Transfer ke Rekening:</p>
                      <p className="font-bold text-gray-900 text-lg">BCA 1801390523</p>
                      <p className="font-medium text-gray-700 mb-2">a.n. Ananda Aldiansyah</p>
                      <img src="/bca-logo.png" alt="BCA" className="h-8 mx-auto object-contain mt-2" />
                    </div>
                  )}
                </div>

                {customerInfo.paymentMethod === 'Transfer' && (
                  <div className="mb-4">
                    <button 
                      onClick={sendBillingWA}
                      className="w-full mb-6 bg-[#25D366] hover:bg-[#128C7E] text-white font-bold py-3 px-4 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2 mt-2"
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
                      <div className={`border border-dashed rounded-lg p-4 flex flex-col items-center justify-center text-center gap-2 transition-colors ${photoTransfer ? 'border-green-300 bg-green-50' : 'border-sky-300 bg-white'}`}>
                        {photoTransfer ? (
                          <><img src={photoTransfer} alt="Transfer" className="h-24 w-full rounded object-contain shadow-sm border border-gray-200 bg-white" /><span className="text-[10px] font-bold text-green-700 uppercase mt-2">Foto Siap</span></>
                        ) : (
                          <><Camera className="w-8 h-8 text-sky-400 mb-1" /><span className="text-sm font-medium text-sky-700">Bukti Pembayaran / Transfer</span></>
                        )}
                      </div>
                      <div className="flex gap-2">
                         <button onClick={() => setCaptureMode('transfer')} className="flex-1 text-sm bg-sky-100 text-sky-700 py-2 rounded-lg hover:bg-sky-200 font-medium flex items-center justify-center gap-2"><Camera className="w-4 h-4"/> Buka Kamera</button>
                         <button onClick={() => document.getElementById('gallery-input-transfer')?.click()} className="flex-1 text-sm bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200 font-medium flex items-center justify-center gap-2"><ImageIcon className="w-4 h-4"/> Pilih Galeri</button>
                      </div>
                    </div>
                  </div>
                )}

                {customerInfo.paymentMethod === 'Transfer' && (
                  <button 
                    onClick={confirmPayment} 
                    disabled={(!photoTransfer && customerInfo.paymentMethod === 'Transfer') || isUploadingProof}
                    className="w-full bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold py-3 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2 mt-4"
                  >
                    {isUploadingProof ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <FileText className="w-5 h-5" />}
                    {isUploadingProof ? 'Mengupload & Memproses...' : 'Pembayaran Telah Dilakukan'}
                  </button>
                )}
                {customerInfo.paymentMethod !== 'Transfer' && customerInfo.paymentMethod !== 'QRIS' && (
                   <button 
                    onClick={confirmPayment} 
                    disabled={isUploadingProof}
                    className="w-full bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold py-3 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2 mt-4"
                  >
                    <FileText className="w-5 h-5" /> Selesaikan Pesanan
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WEBCAM OVERLAY */}
      {captureMode && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg flex flex-col items-center">
            <div className="w-full flex justify-between items-center mb-4 px-2">
              <h3 className="text-white font-bold text-lg">
                Ambil Foto {captureMode === 'ktp' ? 'KTP/ID' : captureMode === 'customer' ? 'Wajah Pelanggan' : 'Bukti Transfer'}
              </h3>
              <button onClick={() => setCaptureMode(null)} className="text-white/70 hover:text-white p-2">
                <span className="text-2xl leading-none">&times;</span>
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

      {/* Hidden Invoice Template for PDF Generation */}
      {isGenerating && (
        <div ref={invoiceRef} style={{ position: 'fixed', top: '-9999px', left: '-9999px', width: '800px', backgroundColor: '#ffffff', color: '#191919', fontFamily: 'sans-serif', zIndex: -1000, pointerEvents: 'none' }}>
        {/* PAGE 1: Order Details */}
        <div id="invoice-page-1" style={{ padding: '48px', minHeight: '1131px', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', position: 'relative' }}>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #0284c7', paddingBottom: '24px', marginBottom: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <img src="/logo.png" alt="MM Tour and Travel Logo" style={{ height: '80px', objectFit: 'contain' }} onError={(e) => e.currentTarget.style.display = 'none'} />
              <div>
                <h1 style={{ fontSize: '36px', fontWeight: '800', color: '#0284c7', margin: 0 }}>MM TOUR AND TRAVEL</h1>
                <p style={{ color: '#191919', marginTop: '4px', margin: 0, fontWeight: '600', fontSize: '14px' }}>Camera Rental & Accessories</p>
                <p style={{ color: '#666666', marginTop: '4px', margin: 0, fontSize: '11px', maxWidth: '350px', lineHeight: '1.4' }}>
                  Jl. Kemuning Perumahan Villa Ijen No.Blok B7, Watubuncul, Boyolangu, Kec. Glagah, Kabupaten Banyuwangi, Jawa Timur 68424<br/>
                  📞 +62 812-4904-4638
                </p>
              </div>
            </div>
            <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <h2 style={{ fontSize: '30px', fontWeight: 'bold', color: '#191919', margin: 0 }}>INVOICE</h2>
              <p style={{ color: '#666666', fontWeight: '500', margin: 0 }}>{invoiceId}</p>
              <p style={{ color: '#666666', marginTop: '8px', margin: 0 }}>Tanggal: {customerInfo.startDate ? customerInfo.startDate.replace('T', ' ') : new Date().toLocaleDateString('id-ID')}</p>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
            <div style={{ flex: 1, backgroundColor: '#f0f9ff', padding: '24px', borderRadius: '8px', border: '1px solid #e0f2fe', marginRight: '24px' }}>
              <h3 style={{ color: '#075985', fontWeight: 'bold', marginBottom: '8px', textTransform: 'uppercase', fontSize: '14px', letterSpacing: '0.05em', margin: 0 }}>Ditagihkan Kepada:</h3>
              <p style={{ fontSize: '20px', fontWeight: 'bold', color: '#191919', margin: '8px 0' }}>{customerInfo.name || 'Nama Pelanggan'}</p>
              <p style={{ color: '#4b5563', margin: '4px 0' }}>{customerInfo.phone || 'Nomor HP'}</p>
              <p style={{ color: '#4b5563', margin: '4px 0', wordWrap: 'break-word', wordBreak: 'break-all' }}>{customerInfo.address || 'Alamat Pelanggan'}</p>
            </div>
            
            {/* QR CODE SECTION */}
            <div style={{ border: '1px solid #e5e7eb', padding: '12px', borderRadius: '12px', backgroundColor: '#ffffff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}>
              {invoiceQrCode && (
                <img 
                  src={invoiceQrCode} 
                  alt="QR Code" 
                  style={{ width: '120px', height: '120px' }} 
                />
              )}
              <p style={{ margin: '8px 0 0 0', fontSize: '10px', color: '#4b5563', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Scan untuk Pesanan</p>
            </div>
          </div>

          <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', marginBottom: '32px' }}>
            <thead>
              <tr style={{ backgroundColor: '#0284c7', color: '#ffffff' }}>
                <th style={{ padding: '12px 16px', fontWeight: '600', fontSize: '14px' }}>Nama Barang</th>
                <th style={{ padding: '12px 16px', fontWeight: '600', fontSize: '14px' }}>Qty</th>
                <th style={{ padding: '12px 16px', fontWeight: '600', fontSize: '14px' }}>Harga/Hari</th>
                <th style={{ padding: '12px 16px', fontWeight: '600', fontSize: '14px', textAlign: 'right' }}>Subtotal/Hari</th>
              </tr>
            </thead>
            <tbody>
              {items.slice(0, 6).map((item, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #e5e7eb' }}>
                  <td style={{ padding: '16px', fontWeight: '500', color: '#1f2937' }}>
                    <div style={{ marginBottom: '4px' }}>{item.name}</div>
                    <div style={{ fontSize: '11px', color: '#6b7280', fontWeight: 'normal' }}>ID: {item.catalogId || 'CUSTOM'}</div>
                  </td>
                  <td style={{ padding: '16px', color: '#4b5563' }}>{item.qty}</td>
                  <td style={{ padding: '16px', color: '#4b5563' }}>Rp {Number(item.pricePerDay).toLocaleString('id-ID')}</td>
                  <td style={{ padding: '16px', textAlign: 'right', fontWeight: '500', color: '#1f2937' }}>Rp {(Number(item.pricePerDay) * item.qty).toLocaleString('id-ID')}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length > 6 && (
            <p style={{ color: '#0284c7', fontStyle: 'italic', fontSize: '12px', margin: 0, marginBottom: '16px' }}>*Daftar barang berlanjut ke halaman berikutnya...</p>
          )}

          <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            {/* PAYMENT STATUS */}
            <div style={{ padding: '16px 24px', borderRadius: '8px', backgroundColor: customerInfo.paymentStatus === 'Lunas' ? '#dcfce7' : customerInfo.paymentStatus === 'DP' ? '#fef9c3' : customerInfo.paymentStatus === 'Booking' ? '#f3f4f6' : '#fee2e2', border: `1px solid ${customerInfo.paymentStatus === 'Lunas' ? '#86efac' : customerInfo.paymentStatus === 'DP' ? '#fde047' : customerInfo.paymentStatus === 'Booking' ? '#e5e7eb' : '#fca5a5'}` }}>
              <p style={{ margin: 0, fontSize: '12px', color: '#4b5563', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status Pembayaran</p>
              <p style={{ margin: '4px 0 0 0', fontSize: '24px', fontWeight: '900', color: customerInfo.paymentStatus === 'Booking' ? '#4b5563' : getPaymentColor(customerInfo.paymentStatus) }}>
                {customerInfo.paymentStatus}
              </p>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <div style={{ marginBottom: '16px', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px', color: '#4b5563', fontSize: '14px' }}>
                <div>Durasi Sewa: <strong>{durationDays} Hari</strong></div>
                <div>Subtotal: <strong>Rp {baseTotal.toLocaleString('id-ID')}</strong></div>
                {discountAmount > 0 && (
                  <div style={{ color: '#059669' }}>Diskon ({appliedVoucher?.code}): <strong>- Rp {discountAmount.toLocaleString('id-ID')}</strong></div>
                )}
                {(customerInfo.paymentStatus === 'DP' || (customerInfo.paymentStatus === 'Booking' && customerInfo.dpNominal > 0)) && (
                  <div style={{ color: '#d97706' }}>Sudah Dibayar (DP): <strong>- Rp {customerInfo.dpNominal.toLocaleString('id-ID')}</strong></div>
                )}
              </div>
              <div style={{ minWidth: '350px', backgroundColor: '#f0f9ff', padding: '24px', borderRadius: '8px', border: '1px solid #e0f2fe' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontWeight: 'bold', color: '#374151' }}>{(customerInfo.paymentStatus === 'DP' || (customerInfo.paymentStatus === 'Booking' && customerInfo.dpNominal > 0)) ? 'SISA TAGIHAN' : 'GRAND TOTAL'}</span>
                  <span style={{ fontSize: '24px', fontWeight: '900', color: '#0369a1' }}>Rp {Math.max(0, grandTotal - ((customerInfo.paymentStatus === 'DP' || customerInfo.paymentStatus === 'Booking') ? customerInfo.dpNominal : 0)).toLocaleString('id-ID')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* PAGE 1 CONTINUATIONS (DYNAMIC) */}
        {Array.from({ length: Math.ceil(Math.max(0, items.length - 6) / 12) }).map((_, pageIndex) => {
          const startIdx = 6 + (pageIndex * 12);
          const endIdx = startIdx + 12;
          const pageItems = items.slice(startIdx, endIdx);
          
          return (
            <div key={`cont-${pageIndex}`} id={`invoice-page-1-cont-${pageIndex}`} style={{ padding: '48px', minHeight: '1131px', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', position: 'relative', borderTop: '8px solid #0284c7' }}>
              <div style={{ marginBottom: '24px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: 'bold', color: '#0284c7', margin: 0 }}>Lanjutan Daftar Barang (Order: {invoiceId})</h2>
              </div>
              
              <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#0284c7', color: '#ffffff' }}>
                    <th style={{ padding: '12px 16px', fontWeight: '600', fontSize: '14px' }}>Nama Barang</th>
                    <th style={{ padding: '12px 16px', fontWeight: '600', fontSize: '14px' }}>Qty</th>
                    <th style={{ padding: '12px 16px', fontWeight: '600', fontSize: '14px' }}>Harga/Hari</th>
                    <th style={{ padding: '12px 16px', fontWeight: '600', fontSize: '14px', textAlign: 'right' }}>Subtotal/Hari</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((item, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td style={{ padding: '16px', fontWeight: '500', color: '#1f2937' }}>
                        <div style={{ marginBottom: '4px' }}>{item.name}</div>
                        <div style={{ fontSize: '11px', color: '#6b7280', fontWeight: 'normal' }}>ID: {item.catalogId || 'CUSTOM'}</div>
                      </td>
                      <td style={{ padding: '16px', color: '#4b5563' }}>{item.qty}</td>
                      <td style={{ padding: '16px', color: '#4b5563' }}>Rp {Number(item.pricePerDay).toLocaleString('id-ID')}</td>
                      <td style={{ padding: '16px', textAlign: 'right', fontWeight: '500', color: '#1f2937' }}>Rp {(Number(item.pricePerDay) * item.qty).toLocaleString('id-ID')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ marginTop: 'auto', textAlign: 'center', color: '#9ca3af', fontSize: '12px' }}>
                Halaman {pageIndex + 2} dari Total Halaman Invoice
              </div>
            </div>
          );
        })}

        {/* PAGE 2: Customer Details */}
        <div id="invoice-page-2" style={{ padding: '48px', minHeight: '1131px', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', borderTop: '8px solid #0284c7' }}>
          <div style={{ marginBottom: '40px', textAlign: 'center' }}>
            <h2 style={{ fontSize: '30px', fontWeight: 'bold', color: '#0369a1', borderBottom: '2px solid #bae6fd', display: 'inline-block', paddingBottom: '8px', paddingLeft: '32px', paddingRight: '32px', margin: 0 }}>DATA PELANGGAN</h2>
          </div>

          <div style={{ display: 'flex', gap: '48px', justifyContent: 'center', marginBottom: '64px' }}>
            {photoKtp && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <p style={{ fontWeight: 'bold', color: '#374151', marginBottom: '16px', backgroundColor: '#f3f4f6', padding: '8px 24px', borderRadius: '9999px', margin: 0, paddingBottom: '8px' }}>Identitas KTP</p>
                <img src={photoKtp} alt="KTP" style={{ width: '320px', height: 'auto', borderRadius: '12px', border: '1px solid #e5e7eb', marginTop: '16px' }} />
              </div>
            )}
            {photoCustomer && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <p style={{ fontWeight: 'bold', color: '#374151', marginBottom: '16px', backgroundColor: '#f3f4f6', padding: '8px 24px', borderRadius: '9999px', margin: 0, paddingBottom: '8px' }}>Foto Wajah</p>
                <img src={photoCustomer} alt="Wajah" style={{ width: '256px', height: 'auto', borderRadius: '12px', border: '1px solid #e5e7eb', marginTop: '16px' }} />
              </div>
            )}
          </div>

          <div style={{ backgroundColor: '#f0f9ff', borderRadius: '16px', padding: '32px', border: '1px solid #e0f2fe', flex: 1 }}>
            <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#075985', marginBottom: '24px', borderBottom: '1px solid #bae6fd', paddingBottom: '8px', margin: 0 }}>Informasi Lengkap</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px 48px', fontSize: '18px', marginTop: '24px' }}>
              <div>
                <p style={{ color: '#0284c7', fontWeight: '600', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', margin: 0 }}>Nama Lengkap</p>
                <p style={{ fontWeight: 'bold', color: '#111827', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', margin: 0, marginTop: '4px' }}>{customerInfo.name || '-'}</p>
              </div>
              <div>
                <p style={{ color: '#0284c7', fontWeight: '600', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', margin: 0 }}>Instansi / Perusahaan</p>
                <p style={{ fontWeight: 'bold', color: '#111827', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', margin: 0, marginTop: '4px' }}>{customerInfo.institution || '-'}</p>
              </div>
              <div>
                <p style={{ color: '#0284c7', fontWeight: '600', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', margin: 0 }}>Nomor HP</p>
                <p style={{ fontWeight: 'bold', color: '#111827', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', margin: 0, marginTop: '4px' }}>{customerInfo.phone || '-'}</p>
              </div>
              <div>
                <p style={{ color: '#0284c7', fontWeight: '600', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', margin: 0 }}>Jenis Kelamin</p>
                <p style={{ fontWeight: 'bold', color: '#111827', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', margin: 0, marginTop: '4px' }}>{customerInfo.gender === 'L' ? 'Laki-laki' : 'Perempuan'}</p>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <p style={{ color: '#0284c7', fontWeight: '600', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px', margin: 0 }}>Alamat</p>
                <p style={{ fontWeight: 'bold', color: '#111827', borderBottom: '1px solid #e5e7eb', paddingBottom: '8px', margin: 0, marginTop: '4px', minHeight: '48px', wordWrap: 'break-word', wordBreak: 'break-all' }}>{customerInfo.address || '-'}</p>
              </div>
            </div>
          </div>
          
          <div style={{ marginTop: '32px', textAlign: 'center', color: '#9ca3af', fontSize: '14px' }}>
            <p style={{ margin: 0 }}>Dokumen ini adalah bukti resmi penyewaan di MM Tour and Travel.</p>
          </div>
        </div>

        {/* PAGE 3: SYARAT DAN KETENTUAN */}
        <div id="invoice-page-3" style={{ padding: '48px', minHeight: '1131px', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', borderTop: '8px solid #0284c7' }}>
          <div style={{ marginBottom: '40px', textAlign: 'center' }}>
            <h2 style={{ fontSize: '30px', fontWeight: 'bold', color: '#0369a1', borderBottom: '2px solid #bae6fd', display: 'inline-block', paddingBottom: '8px', paddingLeft: '32px', paddingRight: '32px', margin: 0 }}>SYARAT & KETENTUAN SEWA</h2>
          </div>

          <div style={{ flex: 1, color: '#374151', fontSize: '14px', lineHeight: '1.6' }}>
            <div style={{ marginBottom: '16px' }}>
              <h4 style={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px', fontSize: '14px' }}>1. Persyaratan Identitas</h4>
              <ul style={{ paddingLeft: '16px', margin: 0 }}>
                <li>Penyewa wajib menitipkan KTP/SIM/Paspor asli yang masih berlaku selama masa sewa.</li>
                <li>Identitas yang dititipkan harus milik penyewa yang mengambil alat atau terdaftar dalam nota.</li>
              </ul>
            </div>
            
            <div style={{ marginBottom: '16px' }}>
              <h4 style={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px', fontSize: '14px' }}>2. Pengembalian dan Keterlambatan</h4>
              <ul style={{ paddingLeft: '16px', margin: 0 }}>
                <li>Alat dikembalikan sesuai dengan waktu yang tertera pada nota.</li>
                <li>Keterlambatan pengembalian akan dikenakan denda sesuai tarif harian alat per hari keterlambatan.</li>
                <li>Toleransi keterlambatan maksimal 2 jam dari waktu pengembalian. Lebih dari itu dihitung denda 1 hari.</li>
              </ul>
            </div>
            
            <div style={{ marginBottom: '16px' }}>
              <h4 style={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px', fontSize: '14px' }}>3. Kerusakan dan Kehilangan</h4>
              <ul style={{ paddingLeft: '16px', margin: 0 }}>
                <li>Penyewa wajib memeriksa kondisi alat saat pengambilan. Komplain setelah meninggalkan lokasi tidak dilayani.</li>
                <li>Jika terjadi kerusakan, penyewa wajib menanggung biaya perbaikan fisik/mesin atau mengganti sparepart yang rusak (misal: layar pecah, body penyok, lensa baret).</li>
                <li>Jika terjadi kehilangan barang/aksesoris, penyewa wajib mengganti rugi senilai harga barang baru yang sepadan di pasaran saat itu.</li>
              </ul>
            </div>
            
            <div style={{ marginBottom: '16px' }}>
              <h4 style={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px', fontSize: '14px' }}>4. Larangan</h4>
              <ul style={{ paddingLeft: '16px', margin: 0 }}>
                <li>Dilarang membongkar, memodifikasi, atau memperbaiki alat sendiri tanpa izin MM Tour and Travel.</li>
                <li>Dilarang menyewakan kembali (sub-rental) alat kepada pihak ketiga.</li>
                <li>Dilarang membawa alat ke area ekstrem (air laut, hujan lebat) tanpa pelindung memadai (underwater case/rain cover).</li>
              </ul>
            </div>
            
            <div style={{ marginBottom: '16px' }}>
              <h4 style={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px', fontSize: '14px' }}>5. Tanggung Jawab Data</h4>
              <ul style={{ paddingLeft: '16px', margin: 0 }}>
                <li>Penyewa wajib mem-backup mandiri seluruh file/data sebelum memori dikembalikan.</li>
                <li>MM Tour and Travel akan melakukan format memori seketika saat alat dikembalikan. MM Tour and Travel TIDAK bertanggung jawab atas hilangnya data yang belum dipindahkan.</li>
              </ul>
            </div>
          </div>
          
          <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ textAlign: 'center', width: '250px', position: 'relative' }}>
              <p style={{ marginBottom: '10px', color: '#4b5563', fontSize: '14px' }}>Hormat Kami, Pihak MM Tour and Travel</p>
              <div style={{ height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
                <img src="/admin-signature.png" alt="Admin Signature" style={{ maxHeight: '70px', maxWidth: '150px', objectFit: 'contain' }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
              </div>
              <div style={{ borderBottom: '1px solid #9ca3af', width: '200px', margin: '0 auto' }}></div>
              <p style={{ marginTop: '8px', fontWeight: 'bold', color: '#111827', fontSize: '14px', marginBottom: '2px' }}>ANANDA ALDIANSYAH</p>
            <p style={{ margin: 0, color: '#4b5563', fontSize: '12px' }}>MM Tour and Travel Team</p>
            </div>
            <div style={{ textAlign: 'center', width: '250px' }}>
              <p style={{ marginBottom: '10px', color: '#4b5563', fontSize: '14px' }}>Yang Menerima, Penyewa</p>
              <div style={{ height: '70px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
                {signatureUrl && <img src={signatureUrl} alt="Customer Signature" style={{ maxHeight: '70px', maxWidth: '150px', objectFit: 'contain' }} />}
              </div>
              <div style={{ borderBottom: '1px solid #9ca3af', width: '200px', margin: '0 auto' }}></div>
              <p style={{ marginTop: '8px', fontWeight: 'bold', color: '#111827', fontSize: '14px', marginBottom: '4px' }}>{customerInfo.name}</p>
              <p style={{ margin: '0 0 2px 0', color: '#4b5563', fontSize: '12px' }}>{customerInfo.phone || '-'}</p>
              <p style={{ margin: 0, color: '#4b5563', fontSize: '12px', lineHeight: '1.4' }}>{customerInfo.address || '-'}</p>
            </div>
          </div>

          <div style={{ borderTop: '1px solid #e5e7eb', marginTop: '40px', paddingTop: '24px', display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#9ca3af' }}>
            <p>Dengan menerima nota ini, Penyewa dianggap telah membaca dan menyetujui seluruh ketentuan di atas.</p>
            <p>Halaman 3</p>
          </div>
        </div>

        {/* PAGE 4: Transfer Proof (Optional) */}
        {photoTransfer && (
          <div id="invoice-page-4" style={{ padding: '48px', minHeight: '1131px', display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', borderTop: '8px solid #0284c7' }}>
            <div style={{ marginBottom: '40px', textAlign: 'center' }}>
              <h2 style={{ fontSize: '30px', fontWeight: 'bold', color: '#0369a1', borderBottom: '2px solid #bae6fd', display: 'inline-block', paddingBottom: '8px', paddingLeft: '32px', paddingRight: '32px', margin: 0 }}>LAMPIRAN BUKTI TRANSFER</h2>
            </div>
            <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
              <img src={photoTransfer} alt="Bukti Transfer" style={{ maxWidth: '100%', maxHeight: '900px', objectFit: 'contain', borderRadius: '12px', border: '2px solid #e5e7eb' }} />
            </div>
          </div>
        )}
      </div>
      )}

      {isCatalogModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200">
              <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                <h3 className="font-bold text-gray-900 text-lg">Pilih dari Katalog</h3>
                <button onClick={() => setIsCatalogModalOpen(false)} className="text-gray-400 hover:text-gray-600 p-1 rounded-md hover:bg-gray-100 transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="p-4 border-b border-gray-100 bg-gray-50/50">
                <div className="relative">
                  <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Cari kamera, lensa, alat..."
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    autoFocus
                    className="w-full pl-10 pr-4 py-3 bg-white border border-gray-300 rounded-xl focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 shadow-sm text-gray-900"
                  />
                </div>
              </div>
              <div className="overflow-y-auto p-2">
                {catalog.filter(c => c.name.toLowerCase().includes(catalogSearch.toLowerCase())).length === 0 ? (
                  <div className="text-center py-8 text-gray-500">Barang tidak ditemukan</div>
                ) : (
                  catalog.filter(c => c.name.toLowerCase().includes(catalogSearch.toLowerCase())).map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => {
                        const existing = items.find(i => i.id === cat.id);
                        if (existing) {
                          setItems(items.map(i => i.id === cat.id ? { ...i, qty: i.qty + 1 } : i));
                        } else {
                          setItems([...items, { id: cat.id, name: cat.name, pricePerDay: cat.pricePerDay, qty: 1, isCustom: false }]);
                        }
                        setIsCatalogModalOpen(false);
                        setCatalogSearch('');
                      }}
                      className="w-full text-left p-4 hover:bg-sky-50 rounded-lg flex justify-between items-center transition-colors border-b border-transparent hover:border-sky-100"
                    >
                      <span className="font-medium text-gray-900">{cat.name}</span>
                      <span className="text-sky-700 font-semibold text-sm whitespace-nowrap ml-2">Rp {cat.pricePerDay.toLocaleString('id-ID')}</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
    </div>
  );
}

