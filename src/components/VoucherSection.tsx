'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Swal from 'sweetalert2';

interface Voucher {
  code: string;
  type: string;
  value: number;
  notes: string;
}

const empty = { code: '', type: 'Nominal', value: '', notes: '' };
const field = 'mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 bg-gray-50 text-sm';

const discount = ({ type, value }: Voucher) => (type === 'Persen' ? `${value}%` : `Rp ${value.toLocaleString('id-ID')}`);

const send = async (method: 'POST' | 'DELETE', body: object) => {
  const response = await fetch('/api/vouchers', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!data.success) throw new Error(data.error);
};

/** Voucher potongan harga yang dipakai kasir di Pesanan Baru. */
export function VoucherSection() {
  const [vouchers, setVouchers] = useState<Voucher[] | null>(null);
  const [form, setForm] = useState(empty);
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    const data = await fetch('/api/vouchers')
      .then((response) => response.json())
      .catch(() => null);
    setVouchers(data?.success ? data.data : []);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data dimuat dari server saat halaman dibuka
    void load();
  }, [load]);

  const run = async (action: () => Promise<void>) => {
    setWorking(true);
    try {
      await action();
      await load();
    } catch (error) {
      void Swal.fire('Belum berhasil', error instanceof Error && error.message ? error.message : 'Coba lagi.', 'error');
    } finally {
      setWorking(false);
    }
  };

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await send('POST', { ...form, value: Number(form.value) });
      setForm(empty);
    });
  };

  const remove = async (voucher: Voucher) => {
    const answer = await Swal.fire({
      title: `Hapus voucher ${voucher.code}?`,
      text: 'Pesanan lama yang sudah memakainya tidak berubah.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Hapus',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#e11d48',
    });
    if (answer.isConfirmed) void run(() => send('DELETE', { code: voucher.code }));
  };

  return (
    <section className="mt-6 bg-white rounded-xl shadow-sm border border-gray-200 p-5 sm:p-6">
      <h2 className="text-lg font-bold text-gray-900">Voucher</h2>
      <p className="text-gray-500 text-sm mt-1">Potongan harga untuk kasir di Pesanan Baru.</p>

      <form onSubmit={add} className="mt-5 grid gap-3 sm:grid-cols-[1fr_0.8fr_0.8fr_1.4fr_auto] sm:items-end">
        <label className="text-sm font-medium text-gray-700">
          Kode
          <input
            required
            maxLength={20}
            value={form.code}
            onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase().replace(/\s/g, '') })}
            placeholder="LIBURAN10"
            className={field}
          />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Jenis
          <select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} className={field}>
            <option value="Nominal">Rupiah</option>
            <option value="Persen">Persen</option>
          </select>
        </label>
        <label className="text-sm font-medium text-gray-700">
          Potongan
          <input
            required
            type="number"
            min={1}
            max={form.type === 'Persen' ? 100 : undefined}
            value={form.value}
            onChange={(event) => setForm({ ...form, value: event.target.value })}
            placeholder={form.type === 'Persen' ? '10' : '20000'}
            className={field}
          />
        </label>
        <label className="text-sm font-medium text-gray-700">
          Catatan
          <input
            maxLength={100}
            value={form.notes}
            onChange={(event) => setForm({ ...form, notes: event.target.value })}
            placeholder="Opsional"
            className={field}
          />
        </label>
        <button
          type="submit"
          disabled={working}
          className="flex items-center justify-center gap-2 bg-[#0284c7] hover:bg-[#0369a1] text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
        >
          <Plus className="w-4 h-4" /> Tambah
        </button>
      </form>

      {vouchers?.length === 0 && <p className="mt-5 text-sm text-gray-500">Belum ada voucher.</p>}
      {vouchers && vouchers.length > 0 && (
        <ul className="mt-5 divide-y divide-gray-100 text-sm">
          {vouchers.map((voucher) => (
            <li key={voucher.code} className="flex items-center gap-4 py-2">
              <span className="font-semibold text-gray-900">{voucher.code}</span>
              <span className="text-gray-800">{discount(voucher)}</span>
              <span className="min-w-0 flex-1 truncate text-gray-500">{voucher.notes}</span>
              <button
                onClick={() => remove(voucher)}
                disabled={working}
                aria-label={`Hapus voucher ${voucher.code}`}
                className="p-2 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
