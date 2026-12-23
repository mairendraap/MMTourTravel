"use client";

import { useEffect, useState } from "react";
import { QuantityStepper } from "@/components/ui/quantity-stepper";
import { gearKindFor } from "@/content/gear";
import { useContent } from "@/hooks/use-content";
import type { EditableGear } from "@/lib/catalog/edit-catalog";
import { cn } from "@/lib/cn";
import { useBookingStore } from "@/stores/booking-store";
import { EditorFrame } from "./editor-frame";
import { Hint, inputClass, NumberInput, PhotoInput } from "./fields";
import { adminRequest } from "./request";

const API = "/api/admin/gear";

/** Alat baru atau alat yang sudah ada. Unitnya dibaca langsung dari spreadsheet supaya statusnya pasti. */
export function GearForm({ id }: { id?: string }) {
  const [gear, setGear] = useState<EditableGear | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (id === undefined) return;
    adminRequest<{ gear: EditableGear[] }>(API)
      .then((data) => {
        const found = data.gear.find((entry) => entry.id === id);
        if (found) setGear(found);
        else setError("Alat ini sudah tidak ada di katalog. Muat ulang halaman.");
      })
      .catch((cause: Error) => setError(cause.message));
  }, [id]);

  if (id !== undefined && !gear) {
    return (
      <EditorFrame title="Edit alat" dirty={false} onSave={async () => undefined}>
        <p role={error ? "alert" : "status"} className={error ? "font-medium text-danger" : "text-slate"}>
          {error || "Membuka data alat…"}
        </p>
      </EditorFrame>
    );
  }
  return <GearFields gear={gear} />;
}

const blank = { name: "", category: "", pricePerDay: "", photo: "", add: 0, statuses: {} as Record<string, string>, remove: [] as string[] };

function GearFields({ gear }: { gear: EditableGear | null }) {
  const { gear: allGear } = useContent();
  const [initial] = useState(() =>
    gear
      ? { ...blank, name: gear.name, category: gear.category, pricePerDay: String(gear.pricePerDay), photo: gear.photo }
      : { ...blank, add: 1 },
  );
  const [form, setForm] = useState(initial);
  const change = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }));

  const units = gear?.units.filter((unit) => !form.remove.includes(unit.catalogId)) ?? [];
  const minAdd = units.length === 0 ? 1 : 0;
  const add = Math.max(minAdd, form.add);
  const categories = [...new Set(allGear.map((item) => item.category.id).filter(Boolean))];

  /** Alat yang berganti nama atau dihapus dikeluarkan dari keranjang, karena ID-nya ikut hilang. */
  const dropFromCart = () => {
    if (gear) useBookingStore.getState().changeGear(gear.id, -Infinity);
  };

  const save = async () => {
    await adminRequest(API, gear ? "PUT" : "POST", { ...form, id: gear?.id, pricePerDay: Number(form.pricePerDay), add });
    if (form.name !== gear?.name) dropFromCart();
  };
  const remove = async () => {
    await adminRequest(API, "DELETE", { id: gear?.id });
    dropFromCart();
  };

  return (
    <EditorFrame
      title={gear ? "Edit alat" : "Tambah alat"}
      dirty={JSON.stringify(form) !== JSON.stringify(initial)}
      onSave={save}
      onDelete={gear ? remove : undefined}
      deleteLabel="Hapus alat"
    >
      <div>
        <label htmlFor="alat-nama" className="mb-1.5 block w-fit font-semibold">
          Nama alat
        </label>
        <input id="alat-nama" maxLength={40} value={form.name} onChange={(event) => change({ name: event.target.value })} className={cn(inputClass, "h-12")} />
      </div>
      <div>
        <label htmlFor="alat-harga" className="mb-1.5 block w-fit font-semibold">
          Harga per hari
        </label>
        <NumberInput id="alat-harga" prefix="Rp" value={form.pricePerDay} onChange={(pricePerDay) => change({ pricePerDay })} />
      </div>
      <div>
        <label htmlFor="alat-kategori" className="mb-1.5 block w-fit font-semibold">
          Kategori
        </label>
        <input
          id="alat-kategori"
          list="alat-kategori-list"
          maxLength={40}
          value={form.category}
          onChange={(event) => change({ category: event.target.value })}
          className={cn(inputClass, "h-12")}
        />
        <datalist id="alat-kategori-list">
          {categories.map((category) => (
            <option key={category} value={category} />
          ))}
        </datalist>
      </div>
      <div>
        <p className="mb-1.5 font-semibold">Foto</p>
        <PhotoInput
          id="alat-foto"
          value={form.photo}
          onChange={(photo) => change({ photo })}
          emptyLabel={gearKindFor(form.name) ? "Gambar bawaan" : "Belum ada foto"}
        />
        <Hint>Tanpa foto, gambar dipilih dari namanya, misalnya tenda, carrier, atau headlamp.</Hint>
      </div>

      <div>
        <p className="mb-1.5 font-semibold">Unit</p>
        {gear && (
          <ul className="border-t border-line">
            {gear.units.map((unit) => {
              const removed = form.remove.includes(unit.catalogId);
              return (
                <li key={unit.catalogId} className="flex min-h-15 items-center gap-3 border-b border-line">
                  <span className={cn("mr-auto font-semibold tabular-nums", removed && "text-slate line-through")}>{unit.catalogId}</span>
                  {unit.rented ? (
                    <span className="text-slate">{/book/i.test(unit.status) ? "Sudah dipesan" : "Sedang disewa"}</span>
                  ) : (
                    <>
                      {!removed && (
                        <select
                          aria-label={`Status ${unit.catalogId}`}
                          value={form.statuses[unit.catalogId] ?? unit.status}
                          onChange={(event) => change({ statuses: { ...form.statuses, [unit.catalogId]: event.target.value } })}
                          className="h-11 rounded-lg border border-field bg-white px-3"
                        >
                          {[...new Set([unit.status, "Tersedia", "Maintenance"])].map((status) => (
                            <option key={status} value={status}>
                              {status === "Maintenance" ? "Perbaikan" : status}
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          change({ remove: removed ? form.remove.filter((entry) => entry !== unit.catalogId) : [...form.remove, unit.catalogId] })
                        }
                        className={cn("min-h-11 rounded-full px-3 font-semibold", removed ? "text-ocean hover:bg-mist" : "text-danger hover:bg-danger/10")}
                      >
                        {removed ? "Batal hapus" : "Hapus"}
                      </button>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <div className="flex items-center justify-between gap-4 pt-4">
          <span>{gear ? "Tambah unit baru" : "Jumlah unit"}</span>
          <QuantityStepper
            value={String(add)}
            label="Jumlah unit"
            onChange={(by) => change({ add: Math.min(50, Math.max(minAdd, add + by)) })}
            className="w-40"
          />
        </div>
      </div>
    </EditorFrame>
  );
}
