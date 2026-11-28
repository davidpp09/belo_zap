import type { ModoConexion } from "@/lib/contrato";
import { useCarga } from "./useCarga";

/** El modo de conexión, o null mientras carga o si falló la consulta (se trata como simulado). */
export function useModo(): ModoConexion | null {
  const { carga } = useCarga((servicio) => servicio.obtenerModo(), "modo");
  return carga.estado === "listo" ? carga.datos : null;
}
