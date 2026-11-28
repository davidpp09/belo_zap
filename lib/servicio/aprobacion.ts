// Ejecuta una propuesta aprobada contra el MCP, con reintentos y siempre la misma llave.
import type { PropuestaReparto } from "@/lib/contrato";
import { explicarConfirmada, explicarDesconocida, explicarFallida } from "@/lib/explicacion/plantillas";
import type { McpBelo } from "@/lib/mcp/tipos";
import { transicionar } from "@/lib/operaciones/estados";
import { ejecutarConReintentos } from "@/lib/operaciones/reintentos";
import type { Ejecucion, FalloEnCola } from "@/lib/persistencia/estado";

export async function ejecutarAprobacion(
  mcp: McpBelo,
  p: PropuestaReparto,
  dormir?: (ms: number) => Promise<void>,
): Promise<Ejecucion> {
  const llave = p.llaveIdempotencia;
  const r = await ejecutarConReintentos(async () => {
    await mcp.transactionApprove({ llaveIdempotencia: llave, operacionId: p.id });
    if (p.reparto.convertir === 0) return null;
    return mcp.rampFiatCrypto({ llaveIdempotencia: llave, montoUsd: p.reparto.convertir });
  }, { dormir });

  if (r.estado === "confirmada") {
    return { operacionId: p.id, llave, estado: "confirmada", intentos: r.intentos, detalle: r.valor?.movimientoId };
  }
  return { operacionId: p.id, llave, estado: r.estado, intentos: r.intentos, detalle: r.error };
}

/** Pasa la propuesta al estado de la ejecución y mantiene la cola de fallos al día. */
export function aplicarEjecucion(
  p: PropuestaReparto,
  ej: Ejecucion,
  cola: FalloEnCola[],
): { propuesta: PropuestaReparto; fallos: FalloEnCola[] } {
  const sinEsta = cola.filter((f) => f.llave !== ej.llave);
  const base = transicionar(p, ej.estado);

  if (ej.estado === "confirmada") {
    const evidencia = ej.detalle ? [...base.evidencia, ej.detalle] : base.evidencia;
    const propuesta = { ...base, evidencia };
    return { propuesta: { ...propuesta, explicacion: explicarConfirmada(propuesta) }, fallos: sinEsta };
  }
  const explicacion = ej.estado === "desconocida" ? explicarDesconocida() : explicarFallida(ej.detalle ?? "error");
  const fallo: FalloEnCola = { operacionId: p.id, llave: ej.llave, estado: ej.estado, motivo: ej.detalle ?? "" };
  return { propuesta: { ...base, explicacion }, fallos: [...sinEsta, fallo] };
}
