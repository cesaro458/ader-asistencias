import "server-only";

const MAX_INTENTOS = 5;
const VENTANA_MS = 5 * 60 * 1000;

type Registro = { intentos: number; primera: number; bloqueadoHasta: number };

// Límite best-effort en memoria (se reinicia al arrancar el servidor).
const intentosPorClave = new Map<string, Registro>();

export function estaBloqueado(clave: string): boolean {
  const registro = intentosPorClave.get(clave);
  if (!registro) return false;
  if (registro.bloqueadoHasta > Date.now()) return true;
  if (Date.now() - registro.primera > VENTANA_MS) {
    intentosPorClave.delete(clave);
  }
  return false;
}

export function registrarFallo(clave: string): void {
  const ahora = Date.now();
  const registro = intentosPorClave.get(clave);

  if (!registro || ahora - registro.primera > VENTANA_MS) {
    intentosPorClave.set(clave, { intentos: 1, primera: ahora, bloqueadoHasta: 0 });
    return;
  }

  const intentos = registro.intentos + 1;
  intentosPorClave.set(clave, {
    intentos,
    primera: registro.primera,
    bloqueadoHasta: intentos >= MAX_INTENTOS ? ahora + VENTANA_MS : 0,
  });
}

export function reiniciarIntentos(clave: string): void {
  intentosPorClave.delete(clave);
}
