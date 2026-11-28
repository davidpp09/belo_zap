// Aprobar una propuesta en Belo Zap: el agente cotiza y confirma la conversión USDC → COLt en Belo.
// Queda "esperando_aprobacion" hasta que la persona apruebe en el link de Belo con el código del correo.
import type { PropuestaReparto } from "@/lib/contrato";
import * as t from "@/lib/explicacion/plantillas";
import type { McpBelo } from "@/lib/mcp/tipos";
import { transicionar } from "@/lib/operaciones/estados";
import type { Ejecucion, FalloEnCola } from "@/lib/persistencia/estado";
import { detalleConversion } from "./aprobacion-detalle";
import { confirmarEnBelo, pedirYConfirmar } from "./belo-ejecucion";

export async function ejecutarAprobacion(
  mcp: McpBelo,
  p: PropuestaReparto,
  dormir?: (ms: number) => Promise<void>,
  cotizacionId?: string, // cotización vigente ya mostrada: se confirma esa
): Promise<Ejecucion> {
  const base = { operacionId: p.id, llave: p.llaveIdempotencia };
  if (p.reparto.convertir === 0) return { ...base, estado: "confirmada", intentos: 1 }; // nada que pedir en Belo
  if (cotizacionId) {
    const ej = await confirmarEnBelo(mcp, "swap", base, cotizacionId, dormir);
    if (!vencio(ej)) return ej; // si venció justo, se pide una nueva (como Belo: se actualiza sola)
  }
  return pedirYConfirmar(mcp, "swap", base, () => mcp.pedirConversion(p.reparto.convertir), dormir);
}

const vencio = (ej: Ejecucion) => ej.estado === "fallida" && /venci/i.test(ej.detalle ?? "");

/** Revalida una desconocida: si ya había cotización en Belo, reconfirma esa misma (no pide otra). */
export async function revalidarAprobacion(
  mcp: McpBelo,
  p: PropuestaReparto,
  previa: Ejecucion | undefined,
  dormir?: (ms: number) => Promise<void>,
): Promise<Ejecucion> {
  // Reconfirma la misma transacción (si se creó, Belo devuelve esa); si la cotización venció sin crearse, pide otra.
  return ejecutarAprobacion(mcp, p, dormir, previa?.transaccionId);
}

/** Pasa la propuesta al estado de la ejecución y mantiene la cola de fallos al día. */
export function aplicarEjecucion(
  p: PropuestaReparto,
  ej: Ejecucion,
  cola: FalloEnCola[],
): { propuesta: PropuestaReparto; fallos: FalloEnCola[] } {
  const sinEsta = cola.filter((f) => f.llave !== ej.llave);
  const base = transicionar(p, ej.estado);

  if (ej.estado === "esperando_aprobacion") {
    return { propuesta: { ...base, aprobacionBelo: detalleConversion(ej.aprobacion, base), explicacion: t.explicarEsperandoAprobacion() }, fallos: sinEsta };
  }
  if (ej.estado === "confirmada") {
    const evidencia = ej.detalle ? [...base.evidencia, ej.detalle] : base.evidencia;
    const propuesta = { ...base, evidencia };
    return { propuesta: { ...propuesta, explicacion: t.explicarConfirmada(propuesta) }, fallos: sinEsta };
  }
  const explicacion = ej.estado === "desconocida" ? t.explicarDesconocida() : t.explicarFallida(ej.detalle ?? "error");
  const fallo: FalloEnCola = { operacionId: p.id, llave: ej.llave, estado: ej.estado, motivo: ej.detalle ?? "" };
  return { propuesta: { ...base, explicacion }, fallos: [...sinEsta, fallo] };
}
