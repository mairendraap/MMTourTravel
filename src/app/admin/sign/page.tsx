'use client';

import React, { useRef, useState, useEffect } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import Swal from 'sweetalert2';

export default function SignPage() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const sigCanvas = useRef<SignatureCanvas | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sId = params.get('sessionId');
    if (sId) {
      setSessionId(sId);
      // Initialize the session as pending
      fetch(`/api/signature/status?sessionId=${sId}`);
    } else {
      Swal.fire('Error', 'Link tidak valid (Missing Session ID)', 'error');
    }
  }, []);

  const handleClear = () => {
    sigCanvas.current?.clear();
  };

  const handleSave = async () => {
    if (!sessionId) return;
    if (sigCanvas.current?.isEmpty()) {
      Swal.fire('Oops', 'Harap isi tanda tangan terlebih dahulu', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const base64Data = sigCanvas.current?.getTrimmedCanvas().toDataURL('image/png');
      
      const res = await fetch('/api/signature', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, base64Data })
      });
      const result = await res.json();
      
      if (result.success) {
        setIsDone(true);
        Swal.fire('Berhasil!', 'Tanda tangan berhasil disimpan.', 'success');
      } else {
        throw new Error(result.error);
      }
    } catch (err: any) {
      Swal.fire('Gagal', err.message || 'Gagal menyimpan tanda tangan', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isDone) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-sm text-center max-w-sm w-full">
          <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Tanda Tangan Disimpan!</h2>
          <p className="text-gray-500">Anda dapat menutup halaman ini sekarang.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-sm overflow-hidden flex flex-col mt-4">
        <div className="bg-sky-600 p-4 text-center">
          <h1 className="text-xl font-bold text-white">Tanda Tangan Digital</h1>
          <p className="text-sky-100 text-sm">Harap tanda tangani di dalam area putih di bawah</p>
        </div>
        
        <div className="p-4 bg-gray-50 flex-1 flex flex-col">
          <div className="bg-white rounded-xl border-2 border-dashed border-gray-300 overflow-hidden flex-1 relative" style={{ minHeight: '300px' }}>
            <SignatureCanvas 
              ref={sigCanvas}
              penColor="black"
              canvasProps={{
                className: 'signature-canvas absolute inset-0 w-full h-full'
              }}
            />
          </div>
          
          <div className="flex gap-3 mt-6">
            <button 
              onClick={handleClear}
              disabled={isSubmitting}
              className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-3 px-4 rounded-xl transition-colors"
            >
              Hapus
            </button>
            <button 
              onClick={handleSave}
              disabled={isSubmitting || !sessionId}
              className="flex-[2] bg-sky-600 hover:bg-sky-700 text-white font-bold py-3 px-4 rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan Tanda Tangan'}
            </button>
          </div>
        </div>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        html, body { overscroll-behavior-y: contain; } /* Prevent pull-to-refresh on mobile */
      `}} />
    </div>
  );
}
