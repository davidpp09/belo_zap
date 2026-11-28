// Juez: aplica las reglas de la persona y del reto. Proponer, informar, escalar o bloquear.
import type { ResultadoReparto } from "@/lib/dinero/reparto";
import type { EvaluacionEnvio, ReglaEscudo, Senal } from "@/lib/escudo/senales";
import type { Verificacion } from "./shadow";

export type DecisionCobro =
  | { decision: "proponer" }
  | { decision: "informar"; motivo: "bajo_umbral" }
  | { decision: "escalar"; senales: Senal[] };

export type DecisionEnvio =
  | { decision: "proponer" }
  | { decision: "bloquear"; reglasVioladas: ReglaEscudo[]; montoIlegible: boolean };

export function juzgarCobro(verificacion: Verificacion, reparto: ResultadoReparto): DecisionCobro {
  if (!verificacion.ok) return { decision: "escalar", senales: verificacion.senales };
  if (!reparto.aplica) return { decision: "informar", motivo: reparto.motivo };
  return { decision: "proponer" };
}

export function juzgarEnvio(evaluacion: EvaluacionEnvio, montoValido: boolean): DecisionEnvio {
  if (!montoValido || evaluacion.reglasVioladas.length > 0) {
    return { decision: "bloquear", reglasVioladas: evaluacion.reglasVioladas, montoIlegible: !montoValido };
  }
  return { decision: "proponer" };
}
