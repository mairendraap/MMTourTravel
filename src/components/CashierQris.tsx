'use client';

import { RefreshCcw } from 'lucide-react';
import { useEffect, useEffectEvent, useState } from 'react';
import { playSuccess } from '@/utils/sound';

interface Props {
  orderId: string;
  /** Yang harus dibayar. Kalau berubah, QR lama diganti. */
  amount: number;
  customerName?: string;
  customerPhone?: string;
  /** Menyimpan pesanan. Dipanggil sekali setelah pembayaran masuk, dengan data form terbaru. */
  onPaid: () => unknown;
}

type View = 'loading' | 'waiting' | 'expired' | 'failed' | 'paid';

const CREATE_DELAY_MS = 700;
const CHECK_MS = 4000;

const getJson = (url: string, init?: RequestInit) => fetch(url, { ...init, cache: 'no-store' }).then((response) => response.json());

/**
 * QRIS di kasir: membuat QR, menunggu dibayar, lalu menyimpan pesanan.
 * Kalau ditutup lalu dibuka lagi, server memberi QR yang sama, jadi pembayaran yang sudah masuk tetap terbaca.
 */
export default function CashierQris(props: Props) {
  // Nominal atau pesanan berubah: mulai dari awal dengan QR baru.
  return <Qris key={`${props.orderId}-${props.amount}`} {...props} />;
}

function Qris({ orderId, amount, customerName, customerPhone, onPaid }: Props) {
  const [view, setView] = useState<View>('loading');
  const [qr, setQr] = useState({ url: '', testMode: false });
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);

  const create = useEffectEvent(() =>
    getJson('/api/payment/qris', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, grossAmount: amount, customerName, customerPhone }),
    }),
  );

  const save = async () => {
    setSaving(true);
    try {
      await onPaid();
    } finally {
      setSaving(false);
    }
  };
  const onSettled = useEffectEvent(() => {
    playSuccess();
    void save();
  });

  useEffect(() => {
    if (!(amount > 0)) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;

    // Pengecekan berikutnya baru dijadwalkan setelah yang ini selesai, jadi pesanan tidak tersimpan dua kali.
    const check = async (id: string) => {
      const { status } = await getJson(`/api/payment/status?orderId=${encodeURIComponent(id)}`).catch(() => ({ status: 'pending' }));
      if (!live) return;
      if (status === 'paid') {
        setView('paid');
        onSettled();
      } else if (status === 'failed') setView('expired');
      else timer = setTimeout(() => void check(id), CHECK_MS);
    };

    // Ditunda sebentar supaya mengetik nominal DP tidak membuat QR untuk tiap angka.
    timer = setTimeout(async () => {
      const data = await create().catch(() => null);
      if (!live) return;
      if (!data?.success) {
        setError(data?.error || 'Koneksi terputus.');
        setView('failed');
        return;
      }
      setQr({ url: data.qrCodeUrl, testMode: data.testMode });
      setView('waiting');
      void check(data.midtransOrderId);
    }, CREATE_DELAY_MS);

    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [amount, attempt]);

  const retry = () => {
    setView('loading');
    setAttempt((count) => count + 1);
  };

  if (!(amount > 0)) {
    return <Frame>Nominalnya masih Rp 0. Isi alat atau nominal DP dulu.</Frame>;
  }
  if (view === 'loading') {
    return (
      <Frame>
        <RefreshCcw className="w-8 h-8 animate-spin text-sky-600 mx-auto mb-2" />
        Membuat QRIS...
      </Frame>
    );
  }
  if (view === 'paid') {
    return (
      <Frame>
        <p className="font-bold text-green-700">Pembayaran Rp {amount.toLocaleString('id-ID')} sudah masuk.</p>
        <p className="mt-1">{saving ? 'Menyimpan pesanan...' : 'Kalau pesanan belum tersimpan, simpan lagi. Pelanggan tidak perlu bayar ulang.'}</p>
        {!saving && <Action onClick={() => void save()}>Simpan Pesanan</Action>}
      </Frame>
    );
  }
  if (view === 'expired' || view === 'failed') {
    return (
      <Frame>
        <p className="text-red-600">{view === 'expired' ? 'QR sudah hangus sebelum dibayar.' : `QRIS gagal dibuat. ${error}`}</p>
        <Action onClick={retry}>Buat QRIS Baru</Action>
      </Frame>
    );
  }
  return (
    <Frame>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/qris-logo.png" alt="QRIS" className="h-7 mx-auto mb-2 object-contain" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr.url} alt="Kode QRIS pembayaran" className="w-full max-w-[230px] aspect-square object-contain mx-auto border border-gray-100 rounded-lg" />
      <p className="mt-3 text-lg font-bold text-gray-900">Rp {amount.toLocaleString('id-ID')}</p>
      <p className="mt-1 text-xs">Menunggu pembayaran. Pesanan tersimpan sendiri setelah pelanggan membayar.</p>
      {qr.testMode && <p className="mt-2 text-xs font-bold text-amber-700">Mode uji coba. QR ini tidak bisa dibayar dengan uang sungguhan.</p>}
    </Frame>
  );
}

const Frame = ({ children }: { children: React.ReactNode }) => (
  <div className="mb-4 p-4 bg-white border border-gray-200 rounded-lg text-center text-sm text-gray-600">{children}</div>
);

const Action = ({ onClick, children }: { onClick: () => void; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} className="mt-3 w-full bg-sky-600 hover:bg-sky-700 text-white font-bold py-2.5 px-4 rounded-lg transition-colors">
    {children}
  </button>
);
