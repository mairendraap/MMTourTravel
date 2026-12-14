'use client';

import { useState, Suspense, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { Camera, CheckCircle, Smartphone, AlertCircle, Loader2, X, QrCode } from 'lucide-react';
import { playShutter, playSuccess } from '@/utils/sound';
import Swal from 'sweetalert2';

function CompanionContent() {
    const searchParams = useSearchParams();
  const session = searchParams.get('s');
  
  const [isUploading, setIsUploading] = useState(false);
  const [lastAction, setLastAction] = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const isScanning = useRef(false);

  useEffect(() => {
    let html5QrCode: any = null;

    if (showScanner) {
      isScanning.current = false;
      import('html5-qrcode').then(({ Html5Qrcode }) => {
        setTimeout(() => {
          html5QrCode = new Html5Qrcode("companion-reader");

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
              
              html5QrCode.stop().then(() => {
                html5QrCode.clear();
                setShowScanner(false);
                processLiveQr(decodedText);
              }).catch(() => {
                setShowScanner(false);
                processLiveQr(decodedText);
              });
            },
            (error: any) => {}
          ).catch((err: any) => {
            console.error("Camera start failed", err);
            Swal.fire('Error', 'Gagal membuka kamera. Pastikan browser diizinkan mengakses kamera.', 'error');
            setShowScanner(false);
          });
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
        } catch(e) { }
      }
    };
  }, [showScanner]);

  const processLiveQr = async (decodedText: string) => {
    setIsUploading(true);
    playSuccess();
    try {
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session,
          action: 'SCAN_INVOICE',
          payload: decodedText
        })
      });
      
      if (res.ok) {
        setLastAction('SCAN_INVOICE');
        setTimeout(() => setLastAction(null), 3000);
        Swal.fire({
          icon: 'success',
          title: 'QR Terdeteksi!',
          text: 'Nota akan segera terbuka di layar PC.',
          timer: 2000,
          showConfirmButton: false
        });
      } else {
        throw new Error('Gagal mengirim ke server');
      }
    } catch (err) {
      console.error(err);
      Swal.fire('Gagal', 'Gagal mengirim data QR. Coba lagi.', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-6 text-center">
        <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Sesi Tidak Valid</h1>
        <p className="text-gray-500">Silakan scan QR Code dari layar komputer kasir Anda untuk memulai.</p>
      </div>
    );
  }

  const resizeImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1200;
          const MAX_HEIGHT = 1200;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }
          
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.8)); // compressed jpeg
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleCapture = async (e: React.ChangeEvent<HTMLInputElement>, action: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    playShutter();
    
    try {
      const base64 = await resizeImage(file);
      
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session,
          action,
          payload: base64
        })
      });
      
      if (res.ok) {
        playSuccess();
        setLastAction(action);
        setTimeout(() => setLastAction(null), 3000);
        Swal.fire({
          icon: 'success',
          title: 'Terkirim!',
          text: 'Foto berhasil dikirim ke PC Kasir.',
          timer: 1500,
          showConfirmButton: false
        });
      } else {
        throw new Error('Gagal mengirim ke server');
      }
    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'Gagal mengirim foto. Coba lagi.', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  

  return (
    <div className="flex flex-col min-h-screen bg-sky-50">

      {showScanner && (
        <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center animate-in fade-in">
          <div className="w-full max-w-sm p-4 text-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold flex items-center gap-2"><QrCode className="w-5 h-5"/> Scan QR</h3>
              <button onClick={() => setShowScanner(false)} className="bg-white/10 hover:bg-white/20 p-2 rounded-full transition-colors">
                <X className="w-6 h-6 text-white" />
              </button>
            </div>
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-square shadow-2xl border-4 border-white/10">
              <div id="companion-reader" className="w-full h-full object-cover"></div>
              <div className="absolute inset-0 pointer-events-none border-2 border-sky-500/50 m-8 rounded-xl">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-sky-400 rounded-tl-lg -m-[2px]"></div>
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-sky-400 rounded-tr-lg -m-[2px]"></div>
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-sky-400 rounded-bl-lg -m-[2px]"></div>
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-sky-400 rounded-br-lg -m-[2px]"></div>
              </div>
            </div>
            <p className="text-center mt-6 text-gray-300 text-sm">Arahkan kamera ke QR Code nota pelanggan</p>
          </div>
        </div>
      )}

      <div className="bg-sky-600 p-6 text-white text-center shadow-md rounded-b-3xl">
        <Smartphone className="w-12 h-12 mx-auto mb-3 opacity-90" />
        <h1 className="text-2xl font-bold tracking-tight">MM Tour and Travel Remote</h1>
        <p className="text-sky-100 text-sm mt-1 opacity-80">Terhubung ke PC Kasir</p>
      </div>

      <div className="flex-1 p-6 flex flex-col justify-center gap-6 max-w-sm mx-auto w-full">
        {isUploading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-12 h-12 text-sky-600 animate-spin mb-4" />
            <p className="text-gray-600 font-medium">Mengirim foto ke PC...</p>
          </div>
        ) : (
          <>
            <label className="relative overflow-hidden group rounded-2xl bg-white shadow-sm border-2 border-transparent hover:border-sky-500 hover:shadow-md transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center p-8 gap-4">
              <div className="bg-blue-100 p-4 rounded-full text-blue-600">
                <Camera className="w-8 h-8" />
              </div>
              <div className="text-center">
                <h3 className="font-bold text-gray-900 text-lg">Foto KTP</h3>
                <p className="text-gray-500 text-xs mt-1">Kirim identitas ke PC</p>
              </div>
              {lastAction === 'PHOTO_KTP' && <CheckCircle className="absolute top-4 right-4 text-green-500 w-6 h-6" />}
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={e => handleCapture(e, 'PHOTO_KTP')} />
            </label>

            <label className="relative overflow-hidden group rounded-2xl bg-white shadow-sm border-2 border-transparent hover:border-emerald-500 hover:shadow-md transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center p-8 gap-4">
              <div className="bg-emerald-100 p-4 rounded-full text-emerald-600">
                <Camera className="w-8 h-8" />
              </div>
              <div className="text-center">
                <h3 className="font-bold text-gray-900 text-lg">Foto Wajah</h3>
                <p className="text-gray-500 text-xs mt-1">Kirim wajah ke PC</p>
              </div>
              {lastAction === 'PHOTO_CUSTOMER' && <CheckCircle className="absolute top-4 right-4 text-green-500 w-6 h-6" />}
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={e => handleCapture(e, 'PHOTO_CUSTOMER')} />
            </label>

            <label className="relative overflow-hidden group rounded-2xl bg-white shadow-sm border-2 border-transparent hover:border-amber-500 hover:shadow-md transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center p-8 gap-4">
              <div className="bg-amber-100 p-4 rounded-full text-amber-600">
                <Camera className="w-8 h-8" />
              </div>
              <div className="text-center">
                <h3 className="font-bold text-gray-900 text-lg">Bukti Transfer</h3>
                <p className="text-gray-500 text-xs mt-1">Kirim struk ke PC</p>
              </div>
              {lastAction === 'PHOTO_TRANSFER' && <CheckCircle className="absolute top-4 right-4 text-green-500 w-6 h-6" />}
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={e => handleCapture(e, 'PHOTO_TRANSFER')} />
            </label>

            <button onClick={() => setShowScanner(true)} className="relative overflow-hidden group rounded-2xl bg-white shadow-sm border-2 border-transparent hover:border-purple-500 hover:shadow-md transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center p-8 gap-4 w-full">
              <div className="bg-purple-100 p-4 rounded-full text-purple-600">
                <QrCode className="w-8 h-8" />
              </div>
              <div className="text-center">
                <h3 className="font-bold text-gray-900 text-lg">Scan QR Live</h3>
                <p className="text-gray-500 text-xs mt-1">Buka pesanan instan di PC</p>
              </div>
              {lastAction === 'SCAN_INVOICE' && <CheckCircle className="absolute top-4 right-4 text-green-500 w-6 h-6" />}
            </button>
          </>
        )}
      </div>
      
      <div className="p-4 text-center text-xs text-gray-400">
        &copy; {new Date().getFullYear()} MM Tour and Travel Dashboard<br/>
        ID: {session?.substring(0,8)}...
      </div>
    </div>
  );
}

export default function CompanionPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-sky-50 flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-sky-600" /></div>}>
      <CompanionContent />
    </Suspense>
  );
}
