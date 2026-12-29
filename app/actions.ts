"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  registrarEntrada,
  registrarSalida,
  verificarPin,
} from "@/lib/asistencias";
import { cerrarSesion, iniciarSesion, requireSesion, sesionActiva } from "@/lib/auth";
import { fechaActual } from "@/lib/fecha";
import { estaBloqueado, registrarFallo, reiniciarIntentos } from "@/lib/limitador";

export type EstadoLogin = { error?: string };

const PIN_REGEX = /^\d{6}$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function claveCliente(): Promise<string> {
  const lista = await headers();
  return (
    lista.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    lista.get("x-real-ip") ||
    "local"
  );
}

export async function login(
  _estado: EstadoLogin,
  formData: FormData,
): Promise<EstadoLogin> {
  if (await sesionActiva()) redirect("/panel");

  const clave = await claveCliente();
  if (estaBloqueado(clave)) {
    return { error: "Demasiados intentos. Esperá unos minutos e intentá nuevamente." };
  }

  const pin = String(formData.get("pin") ?? "").trim();
  if (!PIN_REGEX.test(pin)) {
    return { error: "El PIN debe tener exactamente 6 dígitos." };
  }

  let valido = false;
  try {
    valido = await verificarPin(pin);
  } catch {
    return { error: "No se pudo conectar con Supabase. Revisá las variables en .env.local." };
  }

  if (!valido) {
    registrarFallo(clave);
    await new Promise((resolver) => setTimeout(resolver, 300));
    return { error: "PIN incorrecto. Intentá nuevamente." };
  }

  try {
    await iniciarSesion();
  } catch {
    return { error: "Falta configurar SESSION_SECRET en .env.local." };
  }

  reiniciarIntentos(clave);
  redirect("/panel");
}

export async function logout(): Promise<void> {
  await cerrarSesion();
  redirect("/");
}

export async function registrarAsistencia(formData: FormData): Promise<void> {
  await requireSesion();

  const personalId = String(formData.get("personalId") ?? "");
  if (!UUID_REGEX.test(personalId)) return;

  const tipo = formData.get("tipo") === "salida" ? "salida" : "entrada";
  const fecha = fechaActual();

  if (tipo === "entrada") {
    await registrarEntrada(personalId, fecha);
  } else {
    await registrarSalida(personalId, fecha);
  }

  revalidatePath("/panel");
}
