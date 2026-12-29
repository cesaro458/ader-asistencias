import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { logout, registrarAsistencia } from "../actions";
import { FiltroFecha } from "../filtro-fecha";
import { BotonAsistencia } from "./boton-asistencia";
import {
  obtenerPersonal,
  obtenerRegistros,
  type RegistroAsistencia,
} from "@/lib/asistencias";
import { requireSesion } from "@/lib/auth";
import {
  HORARIO_LABEL,
  desplazarFecha,
  esFechaValida,
  fechaActual,
  formatearDuracion,
  formatearFecha,
  formatearHora,
  formatearMinutos,
  minutosExtra,
  minutosTardanza,
} from "@/lib/fecha";

type Props = { searchParams: Promise<{ fecha?: string | string[] }> };

export default function PanelPage(props: Props) {
  return (
    <Suspense fallback={<PanelCargando />}>
      <ContenidoPanel searchParams={props.searchParams} />
    </Suspense>
  );
}

async function ContenidoPanel({ searchParams }: Props) {
  await connection();
  await requireSesion();

  const params = await searchParams;
  const valorFecha = typeof params.fecha === "string" ? params.fecha : "";
  const dia = esFechaValida(valorFecha) ? valorFecha : fechaActual();
  const hoy = fechaActual();

  const [personal, registros] = await Promise.all([
    obtenerPersonal(),
    obtenerRegistros(dia),
  ]);

  const porPersonal = new Map(registros.map((registro) => [registro.personal_id, registro]));
  const finalizados = registros.filter((registro) => registro.salida !== null).length;
  const enCurso = registros.length - finalizados;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Panel de Asistencias
          </h1>
          <p className="text-sm text-muted capitalize">
            {formatearFecha(dia)} · Horario {HORARIO_LABEL}
          </p>
        </div>
        <form action={logout}>
          <button
            type="submit"
            className="rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium text-muted transition hover:text-foreground"
          >
            Cerrar sesión
          </button>
        </form>
      </header>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2">
          <Link
            href={`/panel?fecha=${desplazarFecha(dia, -1)}`}
            className="rounded-lg border border-border px-3 py-1.5 text-sm text-muted transition hover:text-foreground"
            aria-label="Día anterior"
          >
            ← Anterior
          </Link>
          <Link
            href="/panel"
            className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground transition hover:bg-background"
          >
            Hoy
          </Link>
          <Link
            href={`/panel?fecha=${desplazarFecha(dia, 1)}`}
            className="rounded-lg border border-border px-3 py-1.5 text-sm text-muted transition hover:text-foreground"
            aria-label="Día siguiente"
          >
            Siguiente →
          </Link>
        </div>
        <FiltroFecha
          action="/panel"
          name="fecha"
          valor={dia}
          tipo="date"
          max={hoy}
        />
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <DatoResumen etiqueta="Personal" valor={personal.length} />
        <DatoResumen etiqueta="Registrados" valor={registros.length} />
        <DatoResumen etiqueta="En curso" valor={enCurso} acento="ámbar" />
        <DatoResumen etiqueta="Finalizados" valor={finalizados} acento="verde" />
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {personal.map((persona) => {
          const registro = porPersonal.get(persona.id);
          const finalizada = Boolean(registro?.salida);
          const tardanza = registro ? minutosTardanza(registro.entrada) : 0;
          const extra = registro ? minutosExtra(registro.entrada, registro.salida) : 0;
          const etiqueta = !registro
            ? "Sin registrar"
            : finalizada
              ? "Finalizada"
              : "Presente";
          const estiloEtiqueta = !registro
            ? "bg-zinc-100 text-zinc-600"
            : finalizada
              ? "bg-blue-50 text-blue-700"
              : "bg-emerald-50 text-emerald-700";

          return (
            <article
              key={persona.id}
              className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    <Link
                      href={`/panel/${persona.id}`}
                      className="transition hover:text-accent hover:underline"
                    >
                      {persona.nombre}
                    </Link>
                  </h2>
                  <p className="text-xs text-muted">Personal</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${estiloEtiqueta}`}>
                  {etiqueta}
                </span>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-background p-3">
                <div>
                  <dt className="text-xs text-muted">Entrada</dt>
                  <dd className="mt-1 font-mono text-base font-medium text-foreground">
                    {registro ? formatearHora(registro.entrada) : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Salida</dt>
                  <dd className="mt-1 font-mono text-base font-medium text-foreground">
                    {registro?.salida ? formatearHora(registro.salida) : "—"}
                  </dd>
                </div>
              </dl>

              {registro?.salida ? (
                <p className="mt-2 text-xs text-muted">
                  Duración: {formatearDuracion(registro.entrada, registro.salida)}
                </p>
              ) : null}

              <div className="mt-3 flex flex-wrap gap-2">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    tardanza > 0 ? "bg-amber-50 text-amber-700" : "bg-zinc-100 text-zinc-600"
                  }`}
                >
                  Tardanza:{" "}
                  {registro ? (tardanza > 0 ? formatearMinutos(tardanza) : "0 min") : "—"}
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    extra > 0 ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-600"
                  }`}
                >
                  Extra:{" "}
                  {registro?.salida
                    ? extra > 0
                      ? formatearMinutos(extra)
                      : "0 min"
                    : "—"}
                </span>
              </div>

              <div className="mt-3 flex-1" />

              {finalizada ? (
                <button
                  type="button"
                  disabled
                  className="w-full cursor-not-allowed rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-medium text-muted opacity-70"
                >
                  Jornada registrada
                </button>
              ) : (
                <form action={registrarAsistencia}>
                  <input type="hidden" name="personalId" value={persona.id} />
                  <input type="hidden" name="tipo" value={registro ? "salida" : "entrada"} />
                  <BotonAsistencia
                    etiqueta={registro ? "Registrar salida" : "Registrar entrada"}
                    variante={registro ? "secundario" : "primario"}
                  />
                </form>
              )}

              <Link
                href={`/panel/${persona.id}`}
                className="mt-3 inline-flex w-full items-center justify-center rounded-lg py-1 text-xs font-medium text-accent transition hover:underline"
              >
                Ver historial →
              </Link>
            </article>
          );
        })}
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-base font-semibold text-foreground">Detalle del día</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="pb-2 font-medium">Personal</th>
                <th className="pb-2 font-medium">Entrada</th>
                <th className="pb-2 font-medium">Salida</th>
                <th className="pb-2 font-medium">Duración</th>
                <th className="pb-2 font-medium">Tardanza</th>
                <th className="pb-2 font-medium">Extra</th>
                <th className="pb-2 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {personal.map((persona) => (
                <FilaDetalle
                  key={persona.id}
                  id={persona.id}
                  nombre={persona.nombre}
                  registro={porPersonal.get(persona.id)}
                />
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function DatoResumen({
  etiqueta,
  valor,
  acento,
}: {
  etiqueta: string;
  valor: number;
  acento?: "ámbar" | "verde";
}) {
  const color = acento === "ámbar" ? "text-amber-600" : acento === "verde" ? "text-emerald-600" : "text-foreground";
  return (
    <div className="rounded-2xl border border-border bg-card px-4 py-3 shadow-sm">
      <p className="text-xs text-muted">{etiqueta}</p>
      <p className={`mt-1 text-2xl font-semibold ${color}`}>{valor}</p>
    </div>
  );
}

function FilaDetalle({
  id,
  nombre,
  registro,
}: {
  id: string;
  nombre: string;
  registro?: RegistroAsistencia;
}) {
  const estado = !registro
    ? "Sin registrar"
    : registro.salida
      ? "Finalizada"
      : "Presente";
  const tardanza = registro ? minutosTardanza(registro.entrada) : 0;
  const extra = registro ? minutosExtra(registro.entrada, registro.salida) : 0;

  return (
    <tr>
      <td className="py-3 font-medium text-foreground">
        <Link
          href={`/panel/${id}`}
          className="transition hover:text-accent hover:underline"
        >
          {nombre}
        </Link>
      </td>
      <td className="py-3 font-mono text-muted">
        {registro ? formatearHora(registro.entrada) : "—"}
      </td>
      <td className="py-3 font-mono text-muted">
        {registro?.salida ? formatearHora(registro.salida) : "—"}
      </td>
      <td className="py-3 font-mono text-muted">
        {registro?.salida ? formatearDuracion(registro.entrada, registro.salida) : "—"}
      </td>
      <td className={`py-3 font-mono ${tardanza > 0 ? "text-amber-700" : "text-muted"}`}>
        {tardanza > 0 ? formatearMinutos(tardanza) : "—"}
      </td>
      <td className={`py-3 font-mono ${extra > 0 ? "text-emerald-700" : "text-muted"}`}>
        {extra > 0 ? formatearMinutos(extra) : "—"}
      </td>
      <td className="py-3 text-muted">{estado}</td>
    </tr>
  );
}

function PanelCargando() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-16">
      <p className="text-sm text-muted">Cargando panel...</p>
    </main>
  );
}
