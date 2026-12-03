"use client";

import { useActionState, useState } from "react";
import { submitReview, type ReviewFormState } from "@/lib/reviews/actions";
import { Icon, StarIcon } from "@/components/Icon";

interface Initial {
  voto: number;
  testo: string;
  pro: string;
  contro: string;
  mesiUtilizzo?: number;
  hasReceipt: boolean;
}

const VOTO_LABEL = ["", "Pessimo", "Deludente", "Nella media", "Buono", "Ottimo"];
const MIN_TESTO = 40;

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1.5 text-sm text-red-600 dark:text-red-400">{msg}</p> : null;
}

function Step({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="card p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
          {n}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-7 font-medium">{title}</h2>
          {hint && <p className="text-sm text-muted">{hint}</p>}
          <div className="mt-4">{children}</div>
        </div>
      </div>
    </section>
  );
}

export function ReviewForm({ productId, initial }: { productId: string; initial?: Initial }) {
  const [state, action, pending] = useActionState<ReviewFormState, FormData>(submitReview, {});
  const [voto, setVoto] = useState(initial?.voto ?? 0);
  const [hover, setHover] = useState(0);
  const [len, setLen] = useState(initial?.testo.length ?? 0);
  const [file, setFile] = useState<string | null>(null);
  const fe = state.fieldErrors ?? {};
  const shown = hover || voto;

  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="productId" value={productId} />

      <Step n={1} title="Il tuo voto">
        <fieldset>
          <legend className="sr-only">Voto</legend>
          <input type="hidden" name="voto" value={voto || ""} />
          <div className="flex items-center gap-3">
            <div className="flex gap-1" role="radiogroup" aria-label="Voto da 1 a 5" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={voto === n}
                  aria-label={`${n} stelle`}
                  onClick={() => setVoto(n)}
                  onMouseEnter={() => setHover(n)}
                  className="rounded-lg p-0.5 transition-transform hover:scale-110"
                >
                  <StarIcon fill={n <= shown ? 1 : 0} className="h-9 w-9" />
                </button>
              ))}
            </div>
            <span className="text-sm font-medium text-muted" aria-live="polite">
              {VOTO_LABEL[shown]}
            </span>
          </div>
          <FieldError msg={fe.voto} />
        </fieldset>
      </Step>

      <Step n={2} title="Com'è andata" hint="Come lo usi, su che tipo di pelle, cosa è cambiato, eventuali problemi.">
        <label className="block">
          <span className="label">La tua esperienza</span>
          <textarea
            name="testo"
            required
            rows={6}
            defaultValue={initial?.testo}
            onChange={(e) => setLen(e.target.value.trim().length)}
            className="input resize-y"
          />
        </label>
        <div className="mt-2 flex items-center gap-2">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-border">
            <div
              className={`h-full rounded-full transition-all ${len >= MIN_TESTO ? "bg-ok" : "bg-accent"}`}
              style={{ width: `${Math.min(100, (len / MIN_TESTO) * 100)}%` }}
            />
          </div>
          <span className={`text-xs ${len >= MIN_TESTO ? "text-ok" : "text-muted"}`}>
            {len >= MIN_TESTO ? "Perfetto" : `ancora ${MIN_TESTO - len} caratteri`}
          </span>
        </div>
        <FieldError msg={fe.testo} />

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">Pro (facoltativo)</span>
            <input name="pro" defaultValue={initial?.pro} maxLength={300} className="input" />
          </label>
          <label className="block">
            <span className="label">Contro (facoltativo)</span>
            <input name="contro" defaultValue={initial?.contro} maxLength={300} className="input" />
          </label>
        </div>

        <label className="mt-5 block">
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
      </Step>

      <Step
        n={3}
        title="Verifica l'acquisto"
        hint="Facoltativo, ma la tua recensione otterrà il badge Acquisto verificato e più punti."
      >
        <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-border p-6 text-center transition-colors hover:border-accent/60 hover:bg-accent-soft/40">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ok-soft text-ok">
            <Icon name={file ? "check" : "receipt"} className="h-5 w-5" />
          </span>
          <span className="mt-3 text-sm font-medium">
            {file ? file : "Scontrino o conferma d'ordine"}
          </span>
          <span className="mt-1 text-xs text-muted">
            {file ? "Tocca per cambiarlo" : "Scatta una foto o scegli un file · JPG, PNG, WEBP o PDF, max 5 MB"}
          </span>
          <input
            name="scontrino"
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            capture="environment"
            aria-label="Scontrino o conferma d'ordine (facoltativo)"
            onChange={(e) => setFile(e.target.files?.[0]?.name ?? null)}
            className="sr-only"
          />
        </label>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
          <Icon name="verified" className="h-3.5 w-3.5" />
          {initial?.hasReceipt ? "Hai già caricato uno scontrino: caricane un altro solo per sostituirlo. " : ""}
          Lo vedono solo i moderatori e viene cancellato dopo la verifica.
        </p>
        <FieldError msg={fe.scontrino} />
      </Step>

      {state.error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <button disabled={pending} className="btn-primary w-full !py-3">
        {pending ? "Invio in corso…" : "Invia recensione"}
      </button>
      <p className="text-center text-xs text-muted">Ogni recensione viene letta da una persona prima della pubblicazione.</p>
    </form>
  );
}
