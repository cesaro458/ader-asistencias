import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { FiltroFecha } from "../../filtro-fecha";
import {
  obtenerPersonalPorId,
  obtenerRegistrosPersonal,
  type RegistroAsistencia,
} from "@/lib/asistencias";
import { requireSesion } from "@/lib/auth";
import {
  HORARIO_LABEL,
  desplazarMes,
  esMesValido,
  formatearDuracion,
  formatearFecha,
  formatearHora,
  formatearMes,
  formatearMinutos,
  minutosExtra,
  minutosTardanza,
  mesActual,
} from "@/lib/fecha";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mes?: string | string[] }>;
};

export default function HistorialPage(props: Props) {
  return (
    <Suspense fallback={<HistorialCargando />}>
      <ContenidoHistorial params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}

async function ContenidoHistorial({ params, searchParams }: Props) {
  await connection();
  await requireSesion();

  const { id } = await params;
  if (!UUID_REGEX.test(id)) notFound();

  const consulta = await searchParams;
  const valorMes = typeof consulta.mes === "string" ? consulta.mes : "";
  const mesHoy = mesActual();
  const mes = esMesValido(valorMes) ? valorMes : mesHoy;

  const [persona, registros] = await Promise.all([
    obtenerPersonalPorId(id),
    obtenerRegistrosPersonal(id, mes),
  ]);

  if (!persona || !persona.activo) notFound();

  const finalizados = registros.filter((registro) => registro.salida !== null);
  const enCurso = registros.length - finalizados.length;
  const totalMinutos = finalizados.reduce(
    (suma, registro) =>
      suma +
      Math.max(
        0,
        Math.round(
          (new Date(registro.salida as string).getTime() -
            new Date(registro.entrada).getTime()) /
            60000,
        ),
      ),
    0,
  );
  const promedioMinutos = finalizados.length
    ? Math.round(totalMinutos / finalizados.length)
    : 0;
  const totalTardanza = registros.reduce(
    (suma, registro) => suma + minutosTardanza(registro.entrada),
    0,
  );
  const totalExtra = registros.reduce(
    (suma, registro) => suma + minutosExtra(registro.entrada, registro.salida),
    0,
  );

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/panel"
            className="text-sm font-medium text-accent transition hover:underline"
          >
            ← Volver al panel
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
            Historial de {persona.nombre}
          </h1>
          <p className="text-sm text-muted capitalize">
            {formatearMes(mes)} · Horario {HORARIO_LABEL}
          </p>
        </div>
      </header>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2">
          <Link
            href={`/panel/${id}?mes=${desplazarMes(mes, -1)}`}
            className="rounded-lg border border-border px-3 py-1.5 text-sm text-muted transition hover:text-foreground"
          >
            ← Anterior
          </Link>
          <Link
            href={`/panel/${id}`}
            className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground transition hover:bg-background"
          >
            Este mes
          </Link>
          {mes < mesHoy ? (
            <Link
              href={`/panel/${id}?mes=${desplazarMes(mes, 1)}`}
              className="rounded-lg border border-border px-3 py-1.5 text-sm text-muted transition hover:text-foreground"
            >
              Siguiente →
            </Link>
          ) : (
            <span className="rounded-lg border border-border px-3 py-1.5 text-sm text-muted opacity-50">
              Siguiente →
            </span>
          )}
        </div>
        <FiltroFecha
          action={`/panel/${id}`}
          name="mes"
          valor={mes}
          tipo="month"
          max={mesHoy}
        />
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <DatoHistorial etiqueta="Días registrados" valor={String(registros.length)} />
        <DatoHistorial etiqueta="Horas totales" valor={formatearMinutos(totalMinutos)} />
        <DatoHistorial
          etiqueta="Promedio por jornada"
          valor={finalizados.length ? formatearMinutos(promedioMinutos) : "—"}
        />
        <DatoHistorial
          etiqueta="Tardanza total"
          valor={totalTardanza > 0 ? formatearMinutos(totalTardanza) : "0 min"}
          acento="ámbar"
        />
        <DatoHistorial
          etiqueta="Extra total"
          valor={totalExtra > 0 ? formatearMinutos(totalExtra) : "0 min"}
          acento="verde"
        />
        <DatoHistorial etiqueta="Jornadas en curso" valor={String(enCurso)} />
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-base font-semibold text-foreground">Registros del mes</h2>

        {registros.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">
            No hay registros de asistencia para {persona.nombre} en este mes.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="pb-2 font-medium">Fecha</th>
                  <th className="pb-2 font-medium">Entrada</th>
                  <th className="pb-2 font-medium">Salida</th>
                  <th className="pb-2 font-medium">Duración</th>
                  <th className="pb-2 font-medium">Tardanza</th>
                  <th className="pb-2 font-medium">Extra</th>
                  <th className="pb-2 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {registros.map((registro) => (
                  <FilaHistorial key={registro.id} registro={registro} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

function DatoHistorial({
  etiqueta,
  valor,
  acento,
}: {
  etiqueta: string;
  valor: string;
  acento?: "ámbar" | "verde";
}) {
  const color =
    acento === "ámbar" ? "text-amber-600" : acento === "verde" ? "text-emerald-600" : "text-foreground";
  return (
    <div className="rounded-2xl border border-border bg-card px-4 py-3 shadow-sm">
      <p className="text-xs text-muted">{etiqueta}</p>
      <p className={`mt-1 text-xl font-semibold ${color}`}>{valor}</p>
    </div>
  );
}

function FilaHistorial({ registro }: { registro: RegistroAsistencia }) {
  const finalizada = registro.salida !== null;
  const tardanza = minutosTardanza(registro.entrada);
  const extra = minutosExtra(registro.entrada, registro.salida);

  return (
    <tr>
      <td className="py-3 font-medium capitalize text-foreground">
        {formatearFecha(registro.fecha)}
      </td>
      <td className="py-3 font-mono text-muted">{formatearHora(registro.entrada)}</td>
      <td className="py-3 font-mono text-muted">
        {registro.salida ? formatearHora(registro.salida) : "—"}
      </td>
      <td className="py-3 font-mono text-muted">
        {registro.salida
          ? formatearDuracion(registro.entrada, registro.salida)
          : "—"}
      </td>
      <td className={`py-3 font-mono ${tardanza > 0 ? "text-amber-700" : "text-muted"}`}>
        {tardanza > 0 ? formatearMinutos(tardanza) : "—"}
      </td>
      <td className={`py-3 font-mono ${extra > 0 ? "text-emerald-700" : "text-muted"}`}>
        {extra > 0 ? formatearMinutos(extra) : "—"}
      </td>
      <td className="py-3">
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            finalizada
              ? "bg-blue-50 text-blue-700"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {finalizada ? "Finalizada" : "En curso"}
        </span>
      </td>
    </tr>
  );
}

function HistorialCargando() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-16">
      <p className="text-sm text-muted">Cargando historial...</p>
    </main>
  );
}
