// Traduce el resultado interno de la granja al ResultadoCobro del contrato.
import type { ResultadoCobro } from "@/lib/contrato";
import type { ResultadoGranja } from "@/lib/granja/orquestador";

/** Para aviso o escalado: el operacionId es donde se guarda la traza (obtenerTraza). */
export function resultadoSinPropuesta(r: Exclude<ResultadoGranja, { tipo: "propuesta" }>, operacionId: string): ResultadoCobro {
  if (r.tipo === "escalado") {
    return { tipo: "escalado", operacionId, cobro: r.cobro, senales: r.senales, explicacion: r.explicacion };
  }
  return { tipo: "sin_propuesta", motivo: "bajo_umbral", operacionId, cobro: r.cobro, explicacion: r.explicacion };
}
