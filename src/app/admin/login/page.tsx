'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, Lock, ArrowRight, Loader2 } from 'lucide-react';
import Image from 'next/image';

export default function LoginPage() {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus the input when component mounts
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length === 0) {
      setError('PIN tidak boleh kosong.');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      
      const data = await res.json();
      
      if (data.success) {
        document.cookie = "mmtourandtravel_auth=authenticated_admin; path=/; max-age=2592000; SameSite=Lax";
        window.location.href = '/admin';
      } else {
        setError(data.error || 'PIN salah.');
        setPin('');
        if (inputRef.current) inputRef.current.focus();
      }
    } catch (err: any) {
      setError('Gagal menghubungi server.');
    } finally {
      setLoading(false);
    }
  };

  const handlePinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, ''); // Hanya angka
    setPin(value);
    if (error) setError('');
  };

  return (
    <div className="min-h-screen bg-[#f3f2ef] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-sky-200 rounded-full blur-3xl opacity-50"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-emerald-200 rounded-full blur-3xl opacity-50"></div>
      
      <div className="w-full max-w-md bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/50 p-8 sm:p-10 relative z-10 animate-in fade-in zoom-in-95 duration-500">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="mb-6 relative w-40 h-20">
            <Image 
              src="/logo.png" 
              alt="MM Tour and Travel Logo"
              fill
              className="object-contain drop-shadow-md"
              priority
            />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Admin MM Tour and Travel</h1>
          <p className="text-sm text-gray-500 mt-2 font-medium">Masukkan 5-digit PIN</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Lock className={`h-5 w-5 transition-colors ${pin.length > 0 ? 'text-sky-500' : 'text-gray-400 group-focus-within:text-sky-500'}`} />
              </div>
              <input
                ref={inputRef}
                type="password"
                autoComplete="off"
                inputMode="numeric"
                pattern="[0-9]*"
                value={pin}
                onChange={handlePinChange}
                className={`block w-full pl-11 pr-4 py-4 text-center text-2xl tracking-[1em] font-bold text-gray-900 bg-white/50 border rounded-xl focus:ring-2 focus:outline-none transition-all ${
                  error ? 'border-red-300 focus:ring-red-500/20' : 'border-gray-200 focus:border-sky-500 focus:ring-sky-500/20 hover:border-sky-300'
                }`}
                placeholder="•••••"
                maxLength={20}
                disabled={loading}
              />
            </div>
            
            <div className="h-6 mt-2 text-center">
              {error && (
                <p className="text-sm text-red-500 font-medium animate-in slide-in-from-top-1">
                  {error}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-xl shadow-lg text-sm font-bold text-white bg-sky-600 hover:bg-sky-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none transform transition-all active:scale-[0.98]"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <KeyRound className="w-5 h-5" /> Masuk
              </>
            )}
          </button>
        </form>
        
        <div className="mt-8 text-center text-xs text-gray-400 font-medium">
          Protected System &copy; {new Date().getFullYear()} MM Tour and Travel
        </div>
      </div>
    </div>
  );
}
