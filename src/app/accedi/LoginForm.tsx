"use client";

import { submitKeepingValues } from "@/lib/ui/form";
import { useActionState } from "react";
import { sendMagicLink, type AuthState } from "@/lib/auth/actions";
import { Icon } from "@/components/Icon";

export function LoginForm({ next, signupOpen }: { next: string; signupOpen: boolean }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(sendMagicLink, {});

  if (state.sent) {
    return (
      <div role="status" className="flex flex-col items-center py-2 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ok-soft text-ok">
          <Icon name="check" className="h-5 w-5" />
        </span>
        <p className="mt-3 font-medium">Controlla la tua email</p>
        <p className="mt-1 text-sm text-muted">
          {signupOpen
            ? "Ti abbiamo inviato un link di accesso. Aprilo da questo dispositivo per continuare."
            : "Se l'email ha già un account, ti abbiamo inviato un link di accesso. Aprilo da questo dispositivo per continuare."}
        </p>
      </div>
    );
  }

  return (
    <form action={action} onSubmit={submitKeepingValues(action)} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="label">Email</span>
        <input name="email" type="email" required autoComplete="email" placeholder="nome@esempio.it" className="input" />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <button disabled={pending} className="btn-primary w-full !py-3">
        {pending ? "Attendi…" : "Continua con email"}
      </button>
    </form>
  );
}
