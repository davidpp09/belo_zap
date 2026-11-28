// Pedir y confirmar en Belo con reintentos, siempre sobre la misma cotización: nunca se pide dos veces.
import { mensajeParaPersona } from "@/lib/mcp/errores";
import type { McpBelo, SolicitudBelo } from "@/lib/mcp/tipos";
import { ejecutarConReintentos } from "@/lib/operaciones/reintentos";
import type { Ejecucion } from "@/lib/persistencia/estado";

type Base = Pick<Ejecucion, "operacionId" | "llave">;
type Dormir = ((ms: number) => Promise<void>) | undefined;

/** Confirma (belo_confirm_*) una cotización ya pedida. Idempotente por transactionId: sirve para revalidar. */
export async function confirmarEnBelo(
  mcp: McpBelo, tipo: "swap" | "transfer", base: Base, transaccionId: string, dormir: Dormir, intentosPrevios = 0,
): Promise<Ejecucion> {
  const r = await ejecutarConReintentos(() => mcp.confirmar(tipo, transaccionId), { dormir });
  const comun = { ...base, transaccionId, intentos: intentosPrevios + r.intentos };
  if (r.estado !== "confirmada") return { ...comun, estado: r.estado, detalle: r.error };
  const e = r.valor;
  if (e.estado === "failed") return { ...comun, estado: "fallida", detalle: mensajeParaPersona(e.motivo) };
  if (e.estado === "success") return { ...comun, estado: "confirmada", detalle: e.movimientoId };
  return { ...comun, estado: "esperando_aprobacion", detalle: transaccionId, aprobacion: e.aprobacion };
}

/** Cotiza (belo_preview_*) y confirma. Un error de negocio (p. ej., sin saldo) queda "fallida" sin reintentar. */
export async function pedirYConfirmar(
  mcp: McpBelo, tipo: "swap" | "transfer", base: Base, pedir: () => Promise<SolicitudBelo>, dormir: Dormir,
): Promise<Ejecucion> {
  const cot = await ejecutarConReintentos(pedir, { dormir });
  if (cot.estado !== "confirmada") return { ...base, estado: cot.estado, intentos: cot.intentos, detalle: cot.error };
  const ej = await confirmarEnBelo(mcp, tipo, base, cot.valor.transaccionId, dormir, cot.intentos);
  return { ...ej, cotizacion: cot.valor };
}
