import type { PropuestaReparto } from "@/lib/contrato";
import { explicarCancelada } from "@/lib/explicacion/plantillas";
import { transicionar } from "@/lib/operaciones/estados";

/** pendiente → cancelada. Lanza si la propuesta ya no está pendiente. */
export function cancelar(p: PropuestaReparto): PropuestaReparto {
  return { ...transicionar(p, "cancelada"), explicacion: explicarCancelada() };
}
