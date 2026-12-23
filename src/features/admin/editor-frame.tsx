"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useAdminStore } from "@/stores/admin-store";

interface FrameProps {
  title: string;
  /** Ada isian yang belum disimpan */
  dirty: boolean;
  /** Menyimpan ke server. Kesalahannya dilempar supaya tampil di panel. */
  onSave: () => Promise<unknown>;
  /** Kalau ada, tombol hapus tampil. */
  onDelete?: () => Promise<unknown>;
  deleteLabel?: string;
  children: ReactNode;
}

/** Kerangka panel: judul, isi yang bisa digulir, dan tombol simpan yang selalu terlihat. */
export function EditorFrame({ title, dirty, onSave, onDelete, deleteLabel = "Hapus", children }: FrameProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [ask, setAsk] = useState<"discard" | "delete" | null>(null);
  const [saved, setSaved] = useState(false);
  const busy = saving || refreshing;

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const close = () => useAdminStore.setState({ target: null });
  const tryClose = () => {
    if (busy) return;
    if (dirty) setAsk("discard");
    else close();
  };

  // Panel ditutup setelah halaman di belakangnya memakai data yang baru.
  useEffect(() => {
    if (saved && !refreshing) close();
  }, [saved, refreshing]);

  const run = async (action: () => Promise<unknown>) => {
    setSaving(true);
    setError("");
    setAsk(null);
    try {
      await action();
      startRefresh(() => {
        router.refresh();
        setSaved(true);
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Belum tersimpan. Coba lagi.");
    } finally {
      setSaving(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(onSave);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="judul-edit"
      onCancel={(event) => {
        event.preventDefault();
        tryClose();
      }}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-none translate-x-0 overscroll-contain bg-white text-ink transition-[translate] duration-500 ease-glide backdrop:bg-ink/60 starting:translate-x-full sm:w-140 sm:rounded-l-2xl"
    >
      <form onSubmit={submit} className="flex h-full flex-col" noValidate>
        <header className="flex items-start justify-between gap-4 px-5 pt-5 pb-4 sm:px-7 sm:pt-6">
          <h2 id="judul-edit" className="text-3xl/[1.05] font-extrabold tracking-[-.04em] text-ocean">
            {title}
          </h2>
          <button type="button" aria-label="Tutup" onClick={tryClose} className="-mt-1.5 -mr-2 grid size-11 flex-none place-items-center rounded-full hover:bg-mist">
            <X aria-hidden="true" className="size-5" />
          </button>
        </header>

        <fieldset disabled={busy} className="flex min-h-0 min-w-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-5 pt-1 pb-8 sm:px-7">
          {children}
        </fieldset>

        <footer className="border-t-2 border-ocean px-5 py-4 sm:px-7">
          {error && (
            <p role="alert" className="mb-3 font-medium text-danger">
              {error}
            </p>
          )}
          {ask ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="mr-auto font-semibold">{ask === "discard" ? "Perubahan belum disimpan." : "Yakin dihapus?"}</p>
              <Button variant="outline" onClick={() => setAsk(null)} className="min-h-12 px-5">
                Batal
              </Button>
              <Button
                variant="plain"
                onClick={() => (ask === "discard" ? close() : onDelete && run(onDelete))}
                className="min-h-12 bg-danger px-5 text-white"
              >
                {ask === "discard" ? "Buang" : deleteLabel}
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              {onDelete && (
                <Button variant="plain" disabled={busy} onClick={() => setAsk("delete")} className="px-4 text-danger disabled:bg-transparent">
                  {deleteLabel}
                </Button>
              )}
              <Button type="submit" disabled={busy || !dirty} className="ml-auto min-w-40 disabled:text-slate">
                {busy ? "Menyimpan…" : "Simpan"}
              </Button>
            </div>
          )}
        </footer>
      </form>
    </dialog>
  );
}
