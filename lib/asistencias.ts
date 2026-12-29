import "server-only";
import { getSupabase } from "./supabase";

export type Personal = {
  id: string;
  nombre: string;
  activo: boolean;
};

export type RegistroAsistencia = {
  id: number;
  personal_id: string;
  fecha: string;
  entrada: string;
  salida: string | null;
};

export async function verificarPin(pin: string): Promise<boolean> {
  const { data, error } = await getSupabase().rpc("verificar_pin", { pin });
  if (error) {
    throw new Error(`No se pudo validar el PIN: ${error.message}`);
  }
  return data === true;
}

export async function obtenerPersonal(): Promise<Personal[]> {
  const { data, error } = await getSupabase()
    .from("personal")
    .select("id, nombre, activo")
    .eq("activo", true)
    .order("created_at", { ascending: true })
    .order("nombre", { ascending: true });

  if (error) {
    throw new Error(`No se pudo cargar el personal: ${error.message}`);
  }
  return data ?? [];
}

export async function obtenerRegistros(fecha: string): Promise<RegistroAsistencia[]> {
  const { data, error } = await getSupabase()
    .from("asistencia")
    .select("id, personal_id, fecha, entrada, salida")
    .eq("fecha", fecha)
    .order("entrada", { ascending: true });

  if (error) {
    throw new Error(`No se pudieron cargar las asistencias: ${error.message}`);
  }
  return data ?? [];
}

export async function obtenerPersonalPorId(id: string): Promise<Personal | null> {
  const { data, error } = await getSupabase()
    .from("personal")
    .select("id, nombre, activo")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo cargar la persona: ${error.message}`);
  }
  return data;
}

/** Devuelve todos los registros de una persona dentro de un mes (YYYY-MM), del más reciente al más antiguo. */
export async function obtenerRegistrosPersonal(
  personalId: string,
  mes: string,
): Promise<RegistroAsistencia[]> {
  const [anio, numeroMes] = mes.split("-").map(Number);
  const inicio = `${mes}-01`;
  const fin = new Date(Date.UTC(anio, numeroMes, 0)).toISOString().slice(0, 10);

  const { data, error } = await getSupabase()
    .from("asistencia")
    .select("id, personal_id, fecha, entrada, salida")
    .eq("personal_id", personalId)
    .gte("fecha", inicio)
    .lte("fecha", fin)
    .order("fecha", { ascending: false });

  if (error) {
    throw new Error(`No se pudo cargar el historial: ${error.message}`);
  }
  return data ?? [];
}

async function validarPersonal(personalId: string): Promise<void> {
  const { data, error } = await getSupabase()
    .from("personal")
    .select("id")
    .eq("id", personalId)
    .eq("activo", true)
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo verificar el personal: ${error.message}`);
  }
  if (!data) {
    throw new Error("La persona indicada no existe o está inactiva");
  }
}

export async function registrarEntrada(personalId: string, fecha: string): Promise<void> {
  await validarPersonal(personalId);

  const { error } = await getSupabase()
    .from("asistencia")
    .upsert(
      { personal_id: personalId, fecha, entrada: new Date().toISOString() },
      { onConflict: "personal_id,fecha", ignoreDuplicates: true },
    );

  if (error) {
    throw new Error(`No se pudo registrar la entrada: ${error.message}`);
  }
}

export async function registrarSalida(personalId: string, fecha: string): Promise<void> {
  await validarPersonal(personalId);

  const { error } = await getSupabase()
    .from("asistencia")
    .update({ salida: new Date().toISOString() })
    .eq("personal_id", personalId)
    .eq("fecha", fecha)
    .is("salida", null);

  if (error) {
    throw new Error(`No se pudo registrar la salida: ${error.message}`);
  }
}
