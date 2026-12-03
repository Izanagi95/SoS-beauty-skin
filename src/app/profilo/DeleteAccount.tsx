"use client";

import { useActionState, useState } from "react";
import { deleteAccountAction, type DeleteState } from "@/lib/account/actions";
import { submitKeepingValues } from "@/lib/ui/form";

export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccountAction, {});

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm text-red-600 underline dark:text-red-400">
        Elimina account
      </button>
    );
  }

  return (
    <form action={action} onSubmit={submitKeepingValues(action)} className="card space-y-3 border-red-300 p-4 dark:border-red-900">
      <p className="text-sm">
        Verranno eliminati per sempre il profilo, tutte le tue recensioni, gli scontrini, i punti e i badge. I
        prodotti che hai aggiunto restano nel catalogo senza il tuo nome. L&apos;operazione non si può annullare.
      </p>
      <label className="block text-sm">
        <span className="label">
          Scrivi <strong>ELIMINA</strong> per confermare
        </span>
        <input name="conferma" autoComplete="off" className="input" />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <div className="flex gap-2">
        <button disabled={pending} className="btn bg-red-600 text-white hover:bg-red-700">
          {pending ? "Eliminazione…" : "Elimina definitivamente"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn-secondary">
          Annulla
        </button>
      </div>
    </form>
  );
}
