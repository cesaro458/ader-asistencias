"use client";

import { useFormStatus } from "react-dom";

export function BotonAsistencia({
  etiqueta,
  variante,
}: {
  etiqueta: string;
  variante: "primario" | "secundario";
}) {
  const { pending } = useFormStatus();
  const estilo =
    variante === "primario"
      ? "bg-accent text-white hover:bg-accent-hover"
      : "border border-border bg-background text-foreground hover:bg-border/40";

  return (
    <button
      type="submit"
      disabled={pending}
      className={`w-full rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${estilo}`}
    >
      {pending ? "Registrando..." : etiqueta}
    </button>
  );
}
