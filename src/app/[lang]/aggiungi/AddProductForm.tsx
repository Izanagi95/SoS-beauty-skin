"use client";

import { useActionState, useState } from "react";
import { addProduct, type AddProductState } from "@/lib/catalog/actions";
import { Icon } from "@/components/Icon";
import { submitKeepingValues, useWarnBeforeLeaving } from "@/lib/ui/form";
import { useI18n } from "@/lib/i18n/client";

/** Ridimensiona la foto lato client (max 1600px, JPEG) per upload veloci da mobile. */
async function compress(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 600_000) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

function PhotoInput({ name, label, error }: { name: string; label: string; error?: string }) {
  const { t } = useI18n();
  const [preview, setPreview] = useState<string | null>(null);
  return (
    <label
      className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 p-3 text-center text-sm transition-colors ${preview ? "border-ok/40 bg-surface" : "border-dashed border-border bg-surface hover:border-accent/60 hover:bg-accent-soft/40"}`}
    >
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className="h-36 w-full rounded-xl bg-white object-contain" />
      ) : (
        <span className="flex h-36 items-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
            <Icon name="camera" className="h-6 w-6" />
          </span>
        </span>
      )}
      <span className="inline-flex items-center gap-1 font-medium">
        {preview && <Icon name="check" className="text-ok" />}
        {label}
      </span>
      <span className="text-xs text-muted">{preview ? t("Tocca per cambiarla", "Tap to change it") : t("Scatta o scegli", "Take or choose one")}</span>
      <input
        name={name}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        required
        className="sr-only"
        onChange={async (e) => {
          const input = e.currentTarget;
          const f = input.files?.[0];
          if (!f) return;
          const small = await compress(f);
          const dt = new DataTransfer();
          dt.items.add(small);
          input.files = dt.files;
          setPreview(URL.createObjectURL(small));
        }}
      />
      {error && <span className="text-red-600 dark:text-red-400">{error}</span>}
    </label>
  );
}

export function AddProductForm({ ean }: { ean: string }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState<AddProductState, FormData>(addProduct, {});
  const fe = state.fieldErrors ?? {};
  const [dirty, setDirty] = useState(false);
  useWarnBeforeLeaving(dirty && !pending);
  // Se il server rifiuta, foto e testi restano: si corregge solo il campo indicato
  const submit = submitKeepingValues((fd) => {
    setDirty(false);
    action(fd);
  });

  return (
    <form action={action} onSubmit={submit} onChange={() => setDirty(true)} className="mt-6 space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <PhotoInput name="fronte" label={t("Fronte", "Front")} error={fe.fronte} />
        <PhotoInput name="retro" label={t("Retro", "Back")} error={fe.retro} />
      </div>
      <p className="text-xs text-muted">{t("Sul retro inquadra bene la lista degli ingredienti.", "On the back, make sure the ingredient list is clearly in frame.")}</p>
      <div className="card space-y-4 p-5">
      <label className="block">
        <span className="label">Brand</span>
        <input name="brand" required className="input" />
        {fe.brand && <span className="text-sm text-red-600">{fe.brand}</span>}
      </label>
      <label className="block">
        <span className="label">{t("Nome del prodotto", "Product name")}</span>
        <input name="nome" required placeholder={t("es. Crema idratante viso pelle secca 50 ml", "e.g. Moisturising face cream for dry skin 50 ml")} className="input" />
        {fe.nome && <span className="text-sm text-red-600">{fe.nome}</span>}
      </label>
      <label className="block">
        <span className="label">{t("Codice a barre", "Barcode")}</span>
        <input name="ean" defaultValue={ean} inputMode="numeric" className="input" />
        {fe.ean && <span className="text-sm text-red-600">{fe.ean}</span>}
      </label>
      <label className="block">
        <span className="label">{t("Ingredienti (facoltativo)", "Ingredients (optional)")}</span>
        <textarea name="ingredienti" rows={3} className="input" placeholder={t("Se vuoi, copiali dal retro", "If you like, copy them from the back")} />
      </label>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <button disabled={pending} className="btn-primary w-full !py-3">
        {pending ? t("Caricamento…", "Uploading…") : t("Invia prodotto", "Submit product")}
      </button>
    </form>
  );
}
