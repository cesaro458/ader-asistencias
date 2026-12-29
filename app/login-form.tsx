"use client";

import { useActionState, useState } from "react";
import { login, type EstadoLogin } from "./actions";

export function FormularioPin() {
  const [estado, accion, pendiente] = useActionState<EstadoLogin, FormData>(login, {});
  const [visible, setVisible] = useState(false);

  return (
    <form action={accion} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor="pin" className="text-sm font-medium text-foreground">
          PIN de 6 dígitos
        </label>
        <div className="flex items-center gap-2">
          <input
            id="pin"
            name="pin"
            type={visible ? "text" : "password"}
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            autoComplete="one-time-code"
            autoFocus
            required
            placeholder="••••••"
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-center font-mono text-2xl tracking-[0.45em] text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
          <button
            type="button"
            onClick={() => setVisible((actual) => !actual)}
            className="rounded-xl border border-border px-3 py-3 text-xs font-medium text-muted transition hover:text-foreground"
            aria-label={visible ? "Ocultar PIN" : "Mostrar PIN"}
          >
            {visible ? "Ocultar" : "Ver"}
          </button>
        </div>
      </div>

      {estado.error ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {estado.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pendiente}
        className="rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pendiente ? "Validando..." : "Ingresar al panel"}
      </button>
    </form>
  );
}
