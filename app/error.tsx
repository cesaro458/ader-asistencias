"use client";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-foreground">No se pudo cargar el panel</h1>
        <p className="mt-2 text-sm text-muted">
          Verificá que completaste <code>.env.local</code> y ejecutaste{" "}
          <code>supabase/schema.sql</code> en tu proyecto de Supabase.
        </p>
        <p className="mt-3 rounded-xl bg-background px-3 py-2 font-mono text-xs text-muted">
          {error.message}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
        >
          Reintentar
        </button>
      </div>
    </main>
  );
}
