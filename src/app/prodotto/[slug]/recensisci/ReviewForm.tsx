"use client";

import { useActionState, useState } from "react";
import { submitReview, type ReviewFormState } from "@/lib/reviews/actions";
import { StarIcon } from "@/components/Icon";

interface Initial {
  voto: number;
  testo: string;
  pro: string;
  contro: string;
  mesiUtilizzo?: number;
  hasReceipt: boolean;
}

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-sm text-red-600 dark:text-red-400">{msg}</p> : null;
}

export function ReviewForm({ productId, initial }: { productId: string; initial?: Initial }) {
  const [state, action, pending] = useActionState<ReviewFormState, FormData>(submitReview, {});
  const [voto, setVoto] = useState(initial?.voto ?? 0);
  const [len, setLen] = useState(initial?.testo.length ?? 0);
  const fe = state.fieldErrors ?? {};

  return (
    <form action={action} className="mt-6 space-y-5">
      <input type="hidden" name="productId" value={productId} />

      <fieldset>
        <legend className="label">Voto</legend>
        <input type="hidden" name="voto" value={voto || ""} />
        <div className="flex gap-1" role="radiogroup" aria-label="Voto da 1 a 5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={voto === n}
              aria-label={`${n} stelle`}
              onClick={() => setVoto(n)}
              className="p-0.5"
            >
              <StarIcon fill={n <= voto ? 1 : 0} className="h-8 w-8" />
            </button>
          ))}
        </div>
        <FieldError msg={fe.voto} />
      </fieldset>

      <label className="block">
        <span className="label">La tua esperienza</span>
        <textarea
          name="testo"
          required
          rows={6}
          defaultValue={initial?.testo}
          onChange={(e) => setLen(e.target.value.trim().length)}
          placeholder="Come lo usi, su che tipo di pelle, cosa è cambiato, eventuali problemi…"
          className="input"
        />
        <span className={`mt-1 block text-xs ${len < 40 ? "text-muted" : "text-accent"}`}>{len}/40 caratteri minimi</span>
        <FieldError msg={fe.testo} />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label">Pro (facoltativo)</span>
          <input name="pro" defaultValue={initial?.pro} maxLength={300} className="input" />
        </label>
        <label className="block">
          <span className="label">Contro (facoltativo)</span>
          <input name="contro" defaultValue={initial?.contro} maxLength={300} className="input" />
        </label>
      </div>

      <label className="block">
        <span className="label">Da quanti mesi lo usi?</span>
        <input
          name="mesiUtilizzo"
          type="number"
          min={0}
          max={120}
          inputMode="numeric"
          defaultValue={initial?.mesiUtilizzo}
          className="input !w-32"
        />
        <span className="mt-1 block text-xs text-muted">Ci aiuta a capire i difetti che emergono nel tempo.</span>
        <FieldError msg={fe.mesiUtilizzo} />
      </label>

      <label className="block">
        <span className="label">Scontrino o conferma d&apos;ordine (facoltativo)</span>
        <input
          name="scontrino"
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          capture="environment"
          className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-accent-soft file:px-3 file:py-2 file:text-accent"
        />
        <span className="mt-1 block text-xs text-muted">
          {initial?.hasReceipt ? "Hai già caricato uno scontrino: caricane un altro solo per sostituirlo. " : ""}
          Visibile solo ai moderatori, mai pubblicato. JPG, PNG, WEBP o PDF, max 5 MB.
        </span>
        <FieldError msg={fe.scontrino} />
      </label>

      {state.error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <button disabled={pending} className="btn-primary w-full sm:w-auto">
        {pending ? "Invio in corso…" : "Invia recensione"}
      </button>
    </form>
  );
}
