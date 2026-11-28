// Reglas del escudo, en código. Ningún texto del pedido puede cambiarlas.
import type { Centavos, SenalRiesgo } from "@/lib/contrato";
import { formatearUsd } from "@/lib/dinero/formato";
import type { ReglasBps } from "@/lib/dinero/reglas";
import { normalizar } from "./texto";

export type ReglaEscudo = "monto_destino_nuevo" | "urgencia_destino_nuevo";

export interface Senal {
  tipo: SenalRiesgo;
  detalle: string;
}

export interface EvaluacionEnvio {
  senales: Senal[];
  reglasVioladas: ReglaEscudo[];
}

const URGENCIA = /\b(urgente|urgencia|ya|ahora|rapid\w*|inmediat\w*|apur\w*)\b|cuanto antes|lo antes posible|hoy mismo/;

export function hayUrgencia(texto: string): boolean {
  return URGENCIA.test(normalizar(texto));
}

export function evaluarEnvio(
  p: { monto: Centavos; destinoConHistorial: boolean; urgencia: boolean },
  reglas: ReglasBps,
): EvaluacionEnvio {
  const senales: Senal[] = [];
  const reglasVioladas: ReglaEscudo[] = [];
  const nuevo = !p.destinoConHistorial;

  if (nuevo) senales.push({ tipo: "destino_sin_historial", detalle: "Nunca le enviaste dinero a este destino." });
  if (nuevo && p.monto > reglas.escudoMaxDestinoNuevo) {
    senales.push({
      tipo: "monto_sobre_limite",
      detalle: `${formatearUsd(p.monto)} supera tu límite de ${formatearUsd(reglas.escudoMaxDestinoNuevo)} para destinos nuevos.`,
    });
    reglasVioladas.push("monto_destino_nuevo");
  }
  if (p.urgencia && reglas.escudoUrgencia) {
    senales.push({ tipo: "urgencia", detalle: "El pedido trae prisa (\"urgente\", \"ya\"): es la señal más común de estafa." });
    if (nuevo) reglasVioladas.push("urgencia_destino_nuevo");
  }
  return { senales, reglasVioladas };
}
