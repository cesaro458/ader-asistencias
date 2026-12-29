import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE_NAME = "asistencias_sesion";
export const DURACION_SEGUNDOS = 60 * 60 * 8; // 8 horas

function obtenerSecreto(): string | null {
  const secreto = process.env.SESSION_SECRET;
  return secreto && secreto.length >= 16 ? secreto : null;
}

function firmar(payload: string, secreto: string): string {
  return createHmac("sha256", secreto).update(payload).digest("base64url");
}

export function crearToken(): string {
  const secreto = obtenerSecreto();
  if (!secreto) {
    throw new Error("Configurá SESSION_SECRET (mínimo 16 caracteres) en .env.local");
  }

  const payload = Buffer.from(
    JSON.stringify({ exp: Date.now() + DURACION_SEGUNDOS * 1000 }),
  ).toString("base64url");

  return `${payload}.${firmar(payload, secreto)}`;
}

export function verificarToken(token?: string): boolean {
  if (!token) return false;

  const secreto = obtenerSecreto();
  if (!secreto) return false;

  const [payload, firmaRecibida] = token.split(".");
  if (!payload || !firmaRecibida) return false;

  const firmaEsperada = firmar(payload, secreto);
  const recibida = Buffer.from(firmaRecibida);
  const esperada = Buffer.from(firmaEsperada);
  if (recibida.length !== esperada.length || !timingSafeEqual(recibida, esperada)) {
    return false;
  }

  try {
    const datos = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      exp?: unknown;
    };
    return typeof datos.exp === "number" && datos.exp > Date.now();
  } catch {
    return false;
  }
}
