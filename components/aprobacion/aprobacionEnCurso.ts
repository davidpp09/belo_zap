import type { AprobacionBelo, EstadoOperacion } from "@/lib/contrato";

interface ConAprobacion {
  estado: EstadoOperacion;
  aprobacionBelo?: AprobacionBelo;
}

/** La aprobación de Belo que sigue abierta, o null si la operación ya no espera a Belo. */
export function aprobacionEnCurso(operacion: ConAprobacion): AprobacionBelo | null {
  const abierta = operacion.estado === "esperando_aprobacion" || operacion.estado === "procesando";
  return abierta ? (operacion.aprobacionBelo ?? null) : null;
}
