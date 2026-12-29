import Link from "next/link";

export default function HistorialNoEncontrado() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <h1 className="text-xl font-semibold text-foreground">Personal no encontrado</h1>
        <p className="mt-2 text-sm text-muted">
          El registro solicitado no existe o ya no está activo.
        </p>
        <Link
          href="/panel"
          className="mt-5 inline-block rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
        >
          Volver al panel
        </Link>
      </div>
    </main>
  );
}
