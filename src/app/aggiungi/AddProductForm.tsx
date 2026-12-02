"use client";

import { useActionState, useState } from "react";
import { addProduct, type AddProductState } from "@/lib/catalog/actions";
import { Icon } from "@/components/Icon";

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
  const [preview, setPreview] = useState<string | null>(null);
  return (
    <label className="card flex cursor-pointer flex-col items-center justify-center gap-2 p-4 text-center text-sm">
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className="h-32 w-full rounded-lg object-contain" />
      ) : (
        <span className="flex h-32 items-center text-muted">
          <Icon name="camera" className="h-9 w-9" />
        </span>
      )}
      <span className="font-medium">{label}</span>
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
  const [state, action, pending] = useActionState<AddProductState, FormData>(addProduct, {});
  const fe = state.fieldErrors ?? {};

  return (
    <form action={action} className="mt-6 space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <PhotoInput name="fronte" label="Foto fronte" error={fe.fronte} />
        <PhotoInput name="retro" label="Foto retro (ingredienti)" error={fe.retro} />
      </div>
      <label className="block">
        <span className="label">Brand</span>
        <input name="brand" required className="input" />
        {fe.brand && <span className="text-sm text-red-600">{fe.brand}</span>}
      </label>
      <label className="block">
        <span className="label">Nome del prodotto</span>
        <input name="nome" required placeholder="es. Crema idratante viso pelle secca 50 ml" className="input" />
        {fe.nome && <span className="text-sm text-red-600">{fe.nome}</span>}
      </label>
      <label className="block">
        <span className="label">Codice a barre</span>
        <input name="ean" defaultValue={ean} inputMode="numeric" className="input" />
        {fe.ean && <span className="text-sm text-red-600">{fe.ean}</span>}
      </label>
      <label className="block">
        <span className="label">Ingredienti (facoltativo)</span>
        <textarea name="ingredienti" rows={3} className="input" placeholder="Se vuoi, copiali dal retro" />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <button disabled={pending} className="btn-primary w-full">
        {pending ? "Caricamento…" : "Invia prodotto"}
      </button>
    </form>
  );
}
