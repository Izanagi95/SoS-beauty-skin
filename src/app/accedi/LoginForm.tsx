"use client";

import { useActionState } from "react";
import { sendMagicLink, type AuthState } from "@/lib/auth/actions";

export function LoginForm({ next, signupOpen }: { next: string; signupOpen: boolean }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(sendMagicLink, {});

  if (state.sent) {
    return (
      <p className="card mt-6 p-4 text-sm">
        {signupOpen
          ? "Ti abbiamo inviato un link di accesso. Aprilo da questo dispositivo per continuare."
          : "Se l'email ha già un account, ti abbiamo inviato un link di accesso. Aprilo da questo dispositivo per continuare."}
      </p>
    );
  }

  return (
    <form action={action} className="mt-6 space-y-3">
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="label">Email</span>
        <input name="email" type="email" required autoComplete="email" className="input" />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <button disabled={pending} className="btn-primary w-full">
        {pending ? "Attendi…" : "Continua con email"}
      </button>
    </form>
  );
}
