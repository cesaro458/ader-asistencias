const ZONA_HORARIA = process.env.APP_TIMEZONE || "America/Lima";

export const HORARIO_LABEL = "09:00 – 18:00";
const ENTRADA_MINUTOS = 9 * 60;
const SALIDA_MINUTOS = 18 * 60;

function fechaEnZona(fecha: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA_HORARIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(fecha);
}

/** Fecha local del día en formato YYYY-MM-DD, alineada con la zona horaria configurada. */
export function fechaActual(): string {
  return fechaEnZona(new Date());
}

export function esFechaValida(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

export function desplazarFecha(fecha: string, dias: number): string {
  const fechaUTC = new Date(`${fecha}T00:00:00Z`);
  fechaUTC.setUTCDate(fechaUTC.getUTCDate() + dias);
  return fechaUTC.toISOString().slice(0, 10);
}

export function formatearFecha(fecha: string): string {
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${fecha}T00:00:00Z`));
}

export function mesActual(): string {
  return fechaActual().slice(0, 7);
}

export function esMesValido(valor: string): boolean {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(valor)) return false;
  return !Number.isNaN(new Date(`${valor}-01T00:00:00Z`).getTime());
}

export function desplazarMes(mes: string, meses: number): string {
  const [anio, numeroMes] = mes.split("-").map(Number);
  return new Date(Date.UTC(anio, numeroMes - 1 + meses, 1)).toISOString().slice(0, 7);
}

export function formatearMes(mes: string): string {
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(new Date(`${mes}-01T00:00:00Z`));
}

export function formatearHora(iso: string): string {
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: ZONA_HORARIA,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

export function formatearMinutos(minutos: number): string {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  if (horas === 0) return `${resto} min`;
  if (resto === 0) return `${horas} h`;
  return `${horas} h ${resto} min`;
}

export function formatearDuracion(entrada: string, salida: string): string {
  const minutos = Math.max(
    0,
    Math.round((new Date(salida).getTime() - new Date(entrada).getTime()) / 60000),
  );
  return formatearMinutos(minutos);
}

function minutosAbsolutosLocales(iso: string): number {
  const fecha = new Date(iso);
  const diaEnMinutos = Date.parse(`${fechaEnZona(fecha)}T00:00:00Z`) / 60000;
  const partes = new Intl.DateTimeFormat("en-GB", {
    timeZone: ZONA_HORARIA,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(fecha);
  const valor = (tipo: string) => Number(partes.find((parte) => parte.type === tipo)?.value ?? "0");
  return diaEnMinutos + valor("hour") * 60 + valor("minute") + valor("second") / 60;
}

function inicioDeJornada(entrada: string): number {
  const diaEnMinutos = Date.parse(`${fechaEnZona(new Date(entrada))}T00:00:00Z`) / 60000;
  return diaEnMinutos + ENTRADA_MINUTOS;
}

/** Minutos de tardanza respecto a las 09:00 hora local (0 si llegó a tiempo). */
export function minutosTardanza(entrada: string): number {
  return Math.max(0, Math.round(minutosAbsolutosLocales(entrada) - inicioDeJornada(entrada)));
}

/** Minutos extra respecto a las 18:00 hora local (0 si no registró salida o salió a tiempo). */
export function minutosExtra(entrada: string, salida: string | null): number {
  if (!salida) return 0;
  const finDeJornada = inicioDeJornada(entrada) + (SALIDA_MINUTOS - ENTRADA_MINUTOS);
  return Math.max(0, Math.round(minutosAbsolutosLocales(salida) - finDeJornada));
}
