import { useCarga } from "./useCarga";

export type EstadoModo = "cargando" | "real" | "simulado";

/** Si la consulta del modo falla, se trata como simulado: es lo que hace la lógica al caer al simulador. */
export function useModo(): EstadoModo {
  const { carga } = useCarga((servicio) => servicio.obtenerModo(), "modo");
  if (carga.estado === "cargando") return "cargando";
  if (carga.estado === "error") return "simulado";
  return carga.datos.modo;
}
