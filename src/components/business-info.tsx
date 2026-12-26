'use client';

import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import { site } from '@/content/site';

/** Data usaha di nota dan tagihan. Sumbernya sama dengan landing: dashboard, menu Isi Website. */
export interface BusinessInfo {
  address: string;
  phone: string;
  signer: string;
  bank: { ready: boolean; bank: string; number: string; owner: string };
}

const initial: BusinessInfo = {
  address: site.address,
  phone: site.whatsapp.label,
  signer: site.signer,
  bank: { ready: false, bank: '', number: '', owner: '' },
};

/** Satu halaman dashboard bisa memakai beberapa nota, jadi datanya cukup diambil sekali. */
let request: Promise<BusinessInfo> | undefined;
const load = () =>
  (request ??= fetch('/api/admin/content', { cache: 'no-store' })
    .then((response) => response.json())
    .then((data) => {
      if (!data.success) throw new Error(data.error);
      return data.business as BusinessInfo;
    })
    .catch((error) => {
      request = undefined;
      throw error;
    }));

export function useBusinessInfo() {
  const [info, setInfo] = useState(initial);
  useEffect(() => {
    load().then(setInfo).catch((error) => console.error('Data usaha belum terbaca:', error));
  }, []);
  return info;
}

/** Baris rekening untuk pesan WhatsApp, atau null (dengan pemberitahuan) kalau rekeningnya belum diisi. */
export function bankMessage({ bank }: BusinessInfo) {
  if (!bank.ready) {
    void Swal.fire('Rekening belum diisi', 'Isi dulu di menu Isi Website, bagian Info usaha.', 'warning');
    return null;
  }
  return `🏦 *${bank.bank} ${bank.number}*\n👤 a.n. *${bank.owner}*`;
}

export function BankAccount() {
  const { bank } = useBusinessInfo();
  if (!bank.ready) {
    return (
      <p className="text-sm text-amber-700 font-medium">
        Rekening belum diisi. Isi di <a href="/admin/website" className="underline">Isi Website</a>, bagian Info usaha.
      </p>
    );
  }
  return (
    <>
      <p className="text-sm text-gray-500 font-medium">Transfer ke Rekening:</p>
      <p className="font-bold text-gray-900 text-lg">{bank.bank} {bank.number}</p>
      <p className="font-medium text-gray-700">a.n. {bank.owner}</p>
    </>
  );
}

/** Pesanan dari website tidak menanyakan jenis kelamin, jadi kosong ditulis "-". */
export const genderLabel = (gender?: string) => (/^(L|Laki)/i.test(gender ?? '') ? 'Laki-laki' : /^P/i.test(gender ?? '') ? 'Perempuan' : '-');

/** Kepala nota: logo, nama, alamat, dan nomor telepon. */
export function InvoiceBrand() {
  const { address, phone } = useBusinessInfo();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
      <img src="/logo.png" alt="MM Beau Journey Tour & Travel" style={{ height: '88px', objectFit: 'contain' }} />
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#0284c7', margin: 0, whiteSpace: 'nowrap' }}>MM TOUR AND TRAVEL</h1>
        <p style={{ color: '#191919', margin: 0, fontWeight: '600', fontSize: '14px' }}>Paket Wisata & Sewa Alat Hiking</p>
        <p style={{ color: '#666666', margin: 0, fontSize: '11px', maxWidth: '350px', lineHeight: '1.4' }}>
          {address}<br />
          {phone}
        </p>
      </div>
    </div>
  );
}

const terms = [
  {
    title: 'Persyaratan Identitas',
    items: [
      'Penyewa wajib menitipkan KTP/SIM/Paspor asli yang masih berlaku selama masa sewa.',
      'Identitas yang dititipkan harus milik penyewa yang mengambil alat atau terdaftar dalam nota.',
    ],
  },
  {
    title: 'Pengembalian dan Keterlambatan',
    items: [
      'Alat dikembalikan sesuai dengan waktu yang tertera pada nota.',
      'Keterlambatan pengembalian akan dikenakan denda sesuai tarif harian alat per hari keterlambatan.',
      'Toleransi keterlambatan maksimal 2 jam dari waktu pengembalian. Lebih dari itu dihitung denda 1 hari.',
    ],
  },
  {
    title: 'Kerusakan dan Kehilangan',
    items: [
      'Penyewa wajib memeriksa kondisi alat saat pengambilan. Komplain setelah meninggalkan lokasi tidak dilayani.',
      'Jika terjadi kerusakan, penyewa wajib menanggung biaya perbaikan atau mengganti bagian yang rusak (misal: frame patah, kain sobek, ritsleting rusak).',
      'Jika terjadi kehilangan barang/aksesoris, penyewa wajib mengganti rugi senilai harga barang baru yang sepadan di pasaran saat itu.',
    ],
  },
  {
    title: 'Larangan',
    items: [
      'Dilarang membongkar, memodifikasi, atau memperbaiki alat sendiri tanpa izin MM Tour and Travel.',
      'Dilarang menyewakan kembali (sub-rental) alat kepada pihak ketiga.',
    ],
  },
];

/** Syarat sewa di halaman kedua nota. */
export function RentalTerms() {
  return (
    <div style={{ flex: 1, color: '#374151', fontSize: '14px', lineHeight: '1.6' }}>
      {terms.map(({ title, items }, index) => (
        <div key={title} style={{ marginBottom: '16px' }}>
          <h4 style={{ fontWeight: 'bold', color: '#111827', marginBottom: '4px', fontSize: '14px' }}>{index + 1}. {title}</h4>
          <ul style={{ paddingLeft: '16px', margin: 0 }}>
            {items.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Kolom tanda tangan pihak MM. Ruangnya kosong untuk ditandatangani saat nota dicetak. */
export function AdminSignature() {
  const { signer } = useBusinessInfo();
  return (
    <div style={{ textAlign: 'center', width: '250px', position: 'relative' }}>
      <p style={{ marginBottom: '10px', color: '#4b5563', fontSize: '14px' }}>Hormat Kami, Pihak MM Tour and Travel</p>
      <div style={{ height: '80px' }} />
      <div style={{ borderBottom: '1px solid #9ca3af', width: '200px', margin: '0 auto' }} />
      <p style={{ marginTop: '8px', fontWeight: 'bold', color: '#111827', fontSize: '14px', marginBottom: '2px' }}>{signer}</p>
    </div>
  );
}
