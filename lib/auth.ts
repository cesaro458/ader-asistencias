import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  COOKIE_NAME,
  DURACION_SEGUNDOS,
  crearToken,
  verificarToken,
} from "./session-token";

export async function sesionActiva(): Promise<boolean> {
  const tienda = await cookies();
  return verificarToken(tienda.get(COOKIE_NAME)?.value);
}

export async function iniciarSesion(): Promise<void> {
  const tienda = await cookies();
  tienda.set(COOKIE_NAME, crearToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DURACION_SEGUNDOS,
  });
}

export async function cerrarSesion(): Promise<void> {
  const tienda = await cookies();
  tienda.delete(COOKIE_NAME);
}

export async function requireSesion(): Promise<void> {
  if (!(await sesionActiva())) {
    redirect("/");
  }
}
