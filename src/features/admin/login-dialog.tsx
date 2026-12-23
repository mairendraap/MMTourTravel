"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/text-field";
import { useAdminStore } from "@/stores/admin-store";

const close = () => useAdminStore.setState({ loginOpen: false });

/** Login admin dari landing. PIN-nya sama dengan dashboard dan diperiksa oleh API yang sama. */
export function LoginDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    dialogRef.current?.showModal();
    inputRef.current?.focus();
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!pin) return setError("Isi PIN dulu.");
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.error);
      useAdminStore.setState({ admin: true, loginOpen: false });
    } catch (cause) {
      setError(cause instanceof Error && cause.message ? cause.message : "Belum bisa masuk. Coba lagi.");
      setPin("");
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={close}
      aria-labelledby="masuk-admin"
      className="m-auto w-[min(400px,calc(100vw-32px))] rounded-2xl bg-white p-6 text-ink backdrop:bg-ink/60 sm:p-7"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id="masuk-admin" className="text-3xl/[1.05] font-extrabold tracking-[-.04em] text-ocean">
          Masuk admin
        </h2>
        <button type="button" aria-label="Tutup" onClick={close} className="-mt-2 -mr-2 grid size-11 place-items-center rounded-full hover:bg-mist">
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
      <p className="mt-2 text-slate">Pakai PIN yang sama dengan dashboard.</p>

      <form onSubmit={submit} className="mt-6">
        <label htmlFor="pin-admin" className="mb-1.5 block font-semibold">
          PIN
        </label>
        <input
          ref={inputRef}
          id="pin-admin"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          maxLength={20}
          value={pin}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "pin-admin-error" : undefined}
          className="h-15 w-full rounded-lg border border-field px-4 text-center font-display text-2xl font-extrabold tracking-[.5em] aria-invalid:border-danger"
        />
        {error && <FieldError id="pin-admin-error">{error}</FieldError>}
        <Button type="submit" variant="ocean" disabled={loading} className="mt-5 w-full disabled:text-slate">
          {loading ? "Memeriksa…" : "Masuk"}
        </Button>
      </form>
    </dialog>
  );
}
