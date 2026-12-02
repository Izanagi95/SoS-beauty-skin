"use client";

import { useState } from "react";
import { track } from "@/lib/analytics";
import { Icon } from "@/components/Icon";

/** Apre il menu di condivisione nativo del telefono (WhatsApp, ecc.), altrimenti copia il link. */
export function ShareButton({ title, text }: { title: string; text: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    track("Condividi");
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
      } catch {
        /* condivisione annullata */
      }
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button type="button" onClick={share} className="btn-secondary">
      {copied ? (
        <>
          <Icon name="check" /> Link copiato
        </>
      ) : (
        "Condividi scheda"
      )}
    </button>
  );
}
