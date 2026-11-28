// Últimos movimientos para la lista del inicio: del más nuevo al más viejo, montos en centavos.
import type { Movimiento } from "@/lib/contrato";
import type { McpBelo } from "@/lib/mcp/tipos";

export const LIMITE_MOVIMIENTOS_DEFECTO = 10;
export const LIMITE_MOVIMIENTOS_MAXIMO = 50;

export function validarLimite(limite: number): number {
  if (!Number.isInteger(limite) || limite < 1 || limite > LIMITE_MOVIMIENTOS_MAXIMO) {
    throw new RangeError(`El límite debe ser un entero entre 1 y ${LIMITE_MOVIMIENTOS_MAXIMO} (recibido: ${limite})`);
  }
  return limite;
}

/** Ordena por fecha descendente (desempata por ID) y corta al límite. Devuelve copias. */
export function ultimosMovimientos(movimientos: Movimiento[], limite: number): Movimiento[] {
  validarLimite(limite);
  return [...movimientos]
    .sort((a, b) => (a.fecha === b.fecha ? b.id.localeCompare(a.id) : b.fecha.localeCompare(a.fecha)))
    .slice(0, limite)
    .map((m) => ({ ...m }));
}

/** Lee belo_list_transactions (vía el adaptador) y devuelve los últimos movimientos. */
export async function leerMovimientos(mcp: Pick<McpBelo, "movimientos">, limite: number): Promise<Movimiento[]> {
  validarLimite(limite);
  return ultimosMovimientos(await mcp.movimientos(), limite);
}
