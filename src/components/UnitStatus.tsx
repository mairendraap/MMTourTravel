const LABEL: Record<string, string> = { Book: 'Sudah dipesan', Disewa: 'Sedang disewa', Maintenance: 'Maintenance' };

/** Kode unit di pilihan katalog, dengan tanda kalau unitnya sedang dipakai pesanan lain. */
export function UnitStatus({ id, stock }: { id: string; stock: string }) {
  return (
    <span className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
      {id}
      {LABEL[stock] && <span className="rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-800">{LABEL[stock]}</span>}
    </span>
  );
}
