"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function FiltroFecha({
  action,
  name,
  valor,
  tipo,
  max,
}: {
  action: string;
  name: string;
  valor: string;
  tipo: "date" | "month";
  max: string;
}) {
  const router = useRouter();
  const [pendiente, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-2">
      <input
        type={tipo}
        name={name}
        defaultValue={valor}
        max={max}
        disabled={pendiente}
        aria-label={tipo === "date" ? "Seleccionar fecha" : "Seleccionar mes"}
        onChange={(evento) => {
          const nuevoValor = evento.currentTarget.value;
          if (!nuevoValor) return;
          startTransition(() => {
            router.push(
              `${action}?${name}=${encodeURIComponent(nuevoValor)}`,
              { scroll: false },
            );
          });
        }}
        className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-foreground outline-none focus:border-accent disabled:opacity-60"
      />
      {pendiente ? <span className="text-xs text-muted">Cargando...</span> : null}
    </div>
  );
}
