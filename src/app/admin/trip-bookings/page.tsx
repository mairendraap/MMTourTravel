'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Ban, CheckCircle, MessageCircle, Plus, Printer, RefreshCcw, Trash2, Wallet, XCircle } from 'lucide-react';
import Swal from 'sweetalert2';
import TripInvoiceGenerator, { type TripInvoiceRef } from '@/components/TripInvoiceGenerator';

type Status = 'waiting' | 'unpaid' | 'paid' | 'rejected' | 'cancelled';

interface Booking {
  code: string;
  createdAt: string;
  packageId: string;
  packageName: string;
  date: string;
  pax: number;
  name: string;
  phone: string;
  email: string;
  pickup: string;
  notes: string;
  gear: string;
  total: number;
  status: Status;
  remark: string;
  paymentMethod: string;
  paidAt: string;
}

interface Quota {
  packageId: string;
  period: string;
  maxPax: number;
  note: string;
  row: number;
  used: number | null;
}

const STATUS: Record<Status, { label: string; className: string }> = {
  waiting: { label: 'Menunggu konfirmasi', className: 'bg-amber-100 text-amber-800' },
  unpaid: { label: 'Belum bayar', className: 'bg-sky-100 text-sky-800' },
  paid: { label: 'Lunas', className: 'bg-emerald-100 text-emerald-800' },
  rejected: { label: 'Ditolak', className: 'bg-rose-100 text-rose-800' },
  cancelled: { label: 'Batal', className: 'bg-gray-200 text-gray-700' },
};

const FILTERS: { value: Status | 'all'; label: string }[] = [
  { value: 'waiting', label: 'Perlu dikonfirmasi' },
  { value: 'unpaid', label: 'Belum bayar' },
  { value: 'paid', label: 'Lunas' },
  { value: 'all', label: 'Semua' },
];

const rupiah = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;
const tanggal = (iso: string) =>
  iso ? new Date(`${iso.length === 7 ? `${iso}-01` : iso}T00:00:00`).toLocaleDateString('id-ID', iso.length === 7 ? { month: 'long', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '-';

/** Nomor lokal 08... jadi 628... untuk tautan wa.me. */
const waNumber = (phone: string) => {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return `62${digits}`;
};

/** Tautan halaman cek pesanan di website, dari alamat dashboard yang sedang dibuka. */
const lookupUrl = (code: string) => `${window.location.origin}/cek-pesanan?kode=${code}`;

/** Pesan WhatsApp ke pelanggan sesuai status pesanan. Admin tinggal menekan kirim. */
const customerMessage = (booking: Booking) => {
  const head = `Halo ${booking.name}, ini MM Tour Banyuwangi soal pesanan ${booking.code} (${booking.packageName}, ${tanggal(booking.date)}, ${booking.pax} orang).`;
  switch (booking.status) {
    case 'unpaid':
      return `${head}\n\nPesanan Anda sudah kami konfirmasi. Total ${rupiah(booking.total)}. Silakan bayar di ${lookupUrl(booking.code)}`;
    case 'paid':
      return `${head}\n\nPembayaran sudah kami terima, terima kasih. Sampai ketemu!`;
    case 'rejected':
      return `${head}\n\nMohon maaf, pesanan ini belum bisa kami terima${booking.remark ? `: ${booking.remark}` : '.'}`;
    case 'cancelled':
      return `${head}\n\nPesanan ini sudah dibatalkan${booking.remark ? `: ${booking.remark}` : '.'}`;
    default:
      return `${head}\n\nPesanan Anda sudah kami terima dan sedang kami cek.`;
  }
};

export default function TripBookingsPage() {
  const invoiceRef = useRef<TripInvoiceRef>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [quotas, setQuotas] = useState<Quota[]>([]);
  const [packages, setPackages] = useState<{ id: string; name: string }[]>([]);
  const [filter, setFilter] = useState<Status | 'all'>('waiting');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [working, setWorking] = useState('');
  const [quotaForm, setQuotaForm] = useState({ packageId: 'semua', period: '', maxPax: '', note: '' });

  const packageLabel = (id: string) =>
    id === 'semua' ? 'Semua paket' : (packages.find((tour) => tour.id === id)?.name ?? id);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/admin/tour-bookings', { cache: 'no-store' });
      const data = await response.json();
      if (!data.success) throw new Error(data.error);
      setBookings(data.bookings);
      setQuotas(data.quotas);
      setPackages(data.packages);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Data belum bisa dibaca.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Dimuat sekali saat halaman dibuka; tombol Muat ulang untuk data terbaru.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const dispatchWa = async (booking: Booking, message: string) => {
    const phone = waNumber(booking.phone);
    Swal.fire({ title: 'Mengirim WhatsApp...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
    try {
      const response = await fetch('/api/wa/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: phone, message }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.error || 'Gagal mengirim WhatsApp.');
      await Swal.fire({
        icon: 'success',
        title: 'WhatsApp terkirim',
        text: `Pesan berhasil dikirim ke ${booking.name} lewat nomor WA yang terhubung.`,
        timer: 2200,
        showConfirmButton: false,
      });
    } catch (cause) {
      const fallback = await Swal.fire({
        icon: 'warning',
        title: 'WA Bot belum terhubung',
        text: cause instanceof Error ? cause.message : 'Gagal mengirim lewat WA terhubung.',
        showCancelButton: true,
        confirmButtonText: 'Buka wa.me Manual',
        cancelButtonText: 'Tutup',
        confirmButtonColor: '#16a34a',
      });
      if (fallback.isConfirmed) {
        window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
      }
    }
  };

  const sendWaConnected = async (booking: Booking) => {
    const result = await Swal.fire({
      title: `Kirim WhatsApp ke ${booking.name}`,
      input: 'textarea',
      inputValue: customerMessage(booking),
      inputAttributes: { rows: '5' },
      showCancelButton: true,
      confirmButtonText: 'Kirim via WA Terhubung',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#16a34a',
    });
    if (!result.isConfirmed || !result.value?.trim()) return;
    await dispatchWa(booking, result.value.trim());
  };

  const printInvoice = async (booking: Booking) => {
    if (!invoiceRef.current) return;
    Swal.fire({ title: 'Membuat Nota PDF...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
    try {
      const keterangan = `${booking.packageName} (${booking.pax} orang)${booking.gear ? ` · Alat: ${booking.gear}` : ''}`;
      const result = await invoiceRef.current.generateAndSend(
        {
          id: booking.code,
          agen: booking.name,
          keterangan,
          mulai: tanggal(booking.date),
          selesai: tanggal(booking.date),
          nominal: booking.total,
          phone: booking.phone,
        },
        true,
      );
      if (result.waError) throw new Error(result.waError);
      await Swal.fire({
        icon: 'success',
        title: 'Nota PDF diunduh',
        timer: 1800,
        showConfirmButton: false,
      });
    } catch (cause) {
      Swal.fire({ icon: 'error', title: 'Gagal mencetak nota', text: cause instanceof Error ? cause.message : 'Coba lagi.' });
    }
  };

  const act = async (booking: Booking, action: 'accept' | 'reject' | 'paid' | 'cancel') => {
    let remark = '';
    if (action === 'reject' || action === 'cancel') {
      const result = await Swal.fire({
        title: action === 'reject' ? `Tolak ${booking.code}?` : `Batalkan ${booking.code}?`,
        input: 'text',
        inputLabel: 'Alasan (tampil ke pelanggan di halaman cek pesanan)',
        inputPlaceholder: action === 'reject' ? 'Contoh: kuota tanggal ini sudah penuh' : 'Contoh: permintaan pelanggan',
        showCancelButton: true,
        confirmButtonText: action === 'reject' ? 'Tolak' : 'Batalkan',
        cancelButtonText: 'Kembali',
        confirmButtonColor: '#e11d48',
      });
      if (!result.isConfirmed) return;
      remark = result.value ?? '';
    } else {
      const result = await Swal.fire({
        title: action === 'accept' ? `Terima ${booking.code}?` : `Tandai ${booking.code} lunas?`,
        text:
          action === 'accept'
            ? 'Status jadi Belum bayar dan pelanggan bisa membayar di halaman cek pesanan.'
            : `Pastikan transfer ${rupiah(booking.total)} sudah masuk. Akan dicatat di Cashflow.`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: action === 'accept' ? 'Terima' : 'Tandai lunas',
        cancelButtonText: 'Kembali',
        confirmButtonColor: '#0284c7',
      });
      if (!result.isConfirmed) return;
    }

    setWorking(booking.code);
    try {
      const response = await fetch('/api/admin/tour-bookings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: booking.code, action, remark }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.error);
      await load();
      const next: Status = action === 'accept' ? 'unpaid' : action === 'paid' ? 'paid' : action === 'reject' ? 'rejected' : 'cancelled';
      const notify = await Swal.fire({
        icon: 'success',
        title: 'Status diperbarui',
        text: 'Kabari pelanggan lewat WhatsApp yang terhubung?',
        showCancelButton: true,
        confirmButtonText: 'Kirim WhatsApp',
        cancelButtonText: 'Nanti',
        confirmButtonColor: '#16a34a',
      });
      if (notify.isConfirmed) {
        await dispatchWa(booking, customerMessage({ ...booking, status: next, remark }));
      }
    } catch (cause) {
      Swal.fire({ icon: 'error', title: 'Gagal', text: cause instanceof Error ? cause.message : 'Coba lagi.' });
    } finally {
      setWorking('');
    }
  };

  const addQuota = async (event: React.FormEvent) => {
    event.preventDefault();
    setWorking('quota');
    try {
      const response = await fetch('/api/admin/tour-quota', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...quotaForm, maxPax: Number(quotaForm.maxPax) }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.error);
      setQuotaForm({ packageId: quotaForm.packageId, period: '', maxPax: '', note: '' });
      await load();
    } catch (cause) {
      Swal.fire({ icon: 'error', title: 'Gagal', text: cause instanceof Error ? cause.message : 'Coba lagi.' });
    } finally {
      setWorking('');
    }
  };

  const removeQuota = async (quota: Quota) => {
    const result = await Swal.fire({
      title: 'Hapus batas kuota ini?',
      text: `${packageLabel(quota.packageId)} · ${tanggal(quota.period)} · maks ${quota.maxPax} pax`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Hapus',
      cancelButtonText: 'Kembali',
      confirmButtonColor: '#e11d48',
    });
    if (!result.isConfirmed) return;
    setWorking('quota');
    try {
      const response = await fetch('/api/admin/tour-quota', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ row: quota.row, period: quota.period }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.error);
      await load();
    } catch (cause) {
      Swal.fire({ icon: 'error', title: 'Gagal', text: cause instanceof Error ? cause.message : 'Coba lagi.' });
    } finally {
      setWorking('');
    }
  };

  const shown = filter === 'all' ? bookings : bookings.filter((booking) => booking.status === filter);
  const count = (status: Status) => bookings.filter((booking) => booking.status === status).length;

  return (
    <div className="space-y-6 pb-20">
      <header className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pesanan Trip</h1>
          <p className="text-gray-500 text-sm mt-1">
            Pesanan paket wisata dari website. Terima atau tolak, lalu pelanggan membayar di halaman cek pesanan.
          </p>
        </div>
        <button
          onClick={() => load()}
          disabled={loading}
          className="flex items-center gap-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition disabled:opacity-50"
        >
          <RefreshCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Muat ulang
        </button>
      </header>

      {error && <p className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-4 text-sm font-medium">{error}</p>}

      <section className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="flex flex-wrap gap-2 p-4 border-b border-gray-100">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              onClick={() => setFilter(item.value)}
              className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition ${
                filter === item.value ? 'bg-[#0284c7] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {item.label}
              {item.value !== 'all' && <span className="ml-1.5 opacity-75">{count(item.value)}</span>}
            </button>
          ))}
        </div>

        {loading && bookings.length === 0 ? (
          <p className="p-6 text-sm text-gray-500">Memuat…</p>
        ) : shown.length === 0 ? (
          <p className="p-6 text-sm text-gray-500">Tidak ada pesanan di sini.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {shown.map((booking) => (
              <li key={booking.code} className="p-4 sm:p-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-gray-900">{booking.code}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS[booking.status].className}`}>
                      {STATUS[booking.status].label}
                    </span>
                    <span className="text-xs text-gray-400">masuk {booking.createdAt}</span>
                  </div>
                  <p className="mt-1.5 font-semibold text-gray-800">
                    {booking.packageName} · {tanggal(booking.date)} · {booking.pax} orang · {rupiah(booking.total)}
                  </p>
                  <p className="mt-1 text-sm text-gray-600">
                    {booking.name} · {booking.phone}
                    {booking.email && ` · ${booking.email}`}
                    {booking.pickup && ` · jemput: ${booking.pickup}`}
                  </p>
                  {(booking.gear || booking.notes || booking.remark || booking.paidAt) && (
                    <p className="mt-1 text-sm text-gray-500">
                      {[
                        booking.gear && `Alat: ${booking.gear}`,
                        booking.notes && `Catatan: ${booking.notes}`,
                        booking.remark && `Keterangan: ${booking.remark}`,
                        booking.paidAt && `Dibayar ${booking.paidAt} (${booking.paymentMethod})`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {booking.status === 'waiting' && (
                    <button
                      onClick={() => act(booking, 'accept')}
                      disabled={!!working}
                      className="flex items-center gap-1.5 bg-[#0284c7] hover:bg-[#0369a1] text-white px-3 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                    >
                      <CheckCircle className="w-4 h-4" /> Terima
                    </button>
                  )}
                  {(booking.status === 'waiting' || booking.status === 'unpaid') && (
                    <button
                      onClick={() => act(booking, 'reject')}
                      disabled={!!working}
                      className="flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 px-3 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" /> Tolak
                    </button>
                  )}
                  {booking.status === 'unpaid' && (
                    <button
                      onClick={() => act(booking, 'paid')}
                      disabled={!!working}
                      className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                    >
                      <Wallet className="w-4 h-4" /> Transfer masuk
                    </button>
                  )}
                  {booking.status === 'paid' && (
                    <button
                      onClick={() => act(booking, 'cancel')}
                      disabled={!!working}
                      className="flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                    >
                      <Ban className="w-4 h-4" /> Batalkan
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => printInvoice(booking)}
                    disabled={!!working}
                    className="flex items-center gap-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 px-3 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                  >
                    <Printer className="w-4 h-4" /> Cetak Nota
                  </button>
                  <button
                    type="button"
                    onClick={() => sendWaConnected(booking)}
                    disabled={!!working}
                    className="flex items-center gap-1.5 bg-green-50 hover:bg-green-100 text-green-700 px-3 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                  >
                    <MessageCircle className="w-4 h-4" /> WhatsApp
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <h2 className="text-lg font-bold text-gray-900">Kuota peserta</h2>
        <p className="text-gray-500 text-sm mt-1">
          Batas pax per bulan atau per tanggal. Pesanan yang menunggu konfirmasi, belum bayar, dan lunas ikut dihitung. Tanggal
          yang penuh tidak bisa dipilih di website.
        </p>

        <form onSubmit={addQuota} className="mt-5 grid gap-3 sm:grid-cols-[1.2fr_1fr_0.7fr_1.4fr_auto] sm:items-end">
          <label className="text-sm font-medium text-gray-700">
            Paket
            <select
              value={quotaForm.packageId}
              onChange={(event) => setQuotaForm({ ...quotaForm, packageId: event.target.value })}
              className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 bg-gray-50 text-sm"
            >
              <option value="semua">Semua paket (gabungan)</option>
              {packages.map((tour) => (
                <option key={tour.id} value={tour.id}>
                  {tour.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-gray-700">
            Periode
            <input
              required
              value={quotaForm.period}
              onChange={(event) => setQuotaForm({ ...quotaForm, period: event.target.value.trim() })}
              placeholder="2026-12 atau 2026-12-25"
              pattern="\d{4}-\d{2}(-\d{2})?"
              title="Tulis YYYY-MM untuk sebulan atau YYYY-MM-DD untuk satu tanggal"
              className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 bg-gray-50 text-sm"
            />
          </label>
          <label className="text-sm font-medium text-gray-700">
            Maks pax
            <input
              required
              type="number"
              min={0}
              value={quotaForm.maxPax}
              onChange={(event) => setQuotaForm({ ...quotaForm, maxPax: event.target.value })}
              className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 bg-gray-50 text-sm"
            />
          </label>
          <label className="text-sm font-medium text-gray-700">
            Catatan
            <input
              value={quotaForm.note}
              onChange={(event) => setQuotaForm({ ...quotaForm, note: event.target.value })}
              placeholder="Opsional, misal: libur Natal"
              className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 bg-gray-50 text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={working === 'quota'}
            className="flex items-center justify-center gap-2 bg-[#0284c7] hover:bg-[#0369a1] text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
          >
            <Plus className="w-4 h-4" /> Tambah
          </button>
        </form>

        {quotas.length === 0 ? (
          <p className="mt-5 text-sm text-gray-500">Belum ada batas. Semua tanggal bisa dipesan.</p>
        ) : (
          <table className="mt-5 w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="py-2 font-medium">Paket</th>
                <th className="py-2 font-medium">Periode</th>
                <th className="py-2 font-medium">Terpakai</th>
                <th className="py-2 font-medium">Catatan</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {quotas.map((quota) => {
                const full = quota.used !== null && quota.used >= quota.maxPax;
                return (
                  <tr key={`${quota.row}-${quota.period}`}>
                    <td className="py-2.5 text-gray-800">{packageLabel(quota.packageId)}</td>
                    <td className="py-2.5 text-gray-800">{tanggal(quota.period)}</td>
                    <td className={`py-2.5 font-semibold ${full ? 'text-rose-600' : 'text-gray-800'}`}>
                      {quota.used ?? '-'} / {quota.maxPax} pax{full && ' · penuh'}
                    </td>
                    <td className="py-2.5 text-gray-500">{quota.note}</td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => removeQuota(quota)}
                        disabled={working === 'quota'}
                        aria-label="Hapus batas kuota"
                        className="p-2 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <TripInvoiceGenerator ref={invoiceRef} />
    </div>
  );
}
