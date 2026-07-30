const fs = require('fs');

const file = 'src/app/companion/page.tsx';
let content = fs.readFileSync(file, 'utf8');

// 1. Imports
content = content.replace(
  "import { useState, Suspense } from 'react';",
  "import { useState, Suspense, useEffect, useRef } from 'react';"
);
content = content.replace(
  "import { Camera, CheckCircle, Smartphone, AlertCircle, Loader2 } from 'lucide-react';",
  "import { Camera, CheckCircle, Smartphone, AlertCircle, Loader2, X, QrCode } from 'lucide-react';"
);

// 2. States and hooks
const hookInjection = `  const searchParams = useSearchParams();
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
  };`;

content = content.replace(
  /const searchParams = useSearchParams\(\);[\s\S]*?const \[lastAction, setLastAction\] = useState<string \| null>\(null\);/,
  hookInjection
);

// 3. Remove old handleScanQR
content = content.replace(
  /const handleScanQR = async[\s\S]*?setIsUploading\(false\);\s*\}\s*\};/g,
  ""
);

// 4. Update the render UI
const oldButton = `<label className="relative overflow-hidden group rounded-2xl bg-white shadow-sm border-2 border-transparent hover:border-purple-500 hover:shadow-md transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center p-8 gap-4">
              <div className="bg-purple-100 p-4 rounded-full text-purple-600">
                <Camera className="w-8 h-8" />
              </div>
              <div className="text-center">
                <h3 className="font-bold text-gray-900 text-lg">Scan QR Nota</h3>
                <p className="text-gray-500 text-xs mt-1">Buka pesanan di PC kasir</p>
              </div>
              {lastAction === 'SCAN_INVOICE' && <CheckCircle className="absolute top-4 right-4 text-green-500 w-6 h-6" />}
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleScanQR} />
            </label>`;

const newButton = `<button onClick={() => setShowScanner(true)} className="relative overflow-hidden group rounded-2xl bg-white shadow-sm border-2 border-transparent hover:border-purple-500 hover:shadow-md transition-all active:scale-95 cursor-pointer flex flex-col items-center justify-center p-8 gap-4 w-full">
              <div className="bg-purple-100 p-4 rounded-full text-purple-600">
                <QrCode className="w-8 h-8" />
              </div>
              <div className="text-center">
                <h3 className="font-bold text-gray-900 text-lg">Scan QR Live</h3>
                <p className="text-gray-500 text-xs mt-1">Buka pesanan instan di PC</p>
              </div>
              {lastAction === 'SCAN_INVOICE' && <CheckCircle className="absolute top-4 right-4 text-green-500 w-6 h-6" />}
            </button>`;

content = content.replace(oldButton, newButton);

// 5. Add scanner modal
const modalUI = `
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
`;

content = content.replace('      <div id="companion-reader" className="hidden"></div>', modalUI);

fs.writeFileSync(file, content);
