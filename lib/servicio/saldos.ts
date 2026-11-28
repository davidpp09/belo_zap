// Arma los saldos que ve la persona. El total en USD lo calcula el código con la tasa simulada, nunca la UI.
import type { OrigenPrecio, Saldo, Saldos } from "@/lib/contrato";
import { asegurarEntero } from "@/lib/dinero/centavos";
import { coltACentavosUsd } from "@/lib/dinero/conversion";
import type { McpBelo, RespuestaSaldos } from "@/lib/mcp/tipos";

const ORDEN: Saldo["moneda"][] = ["USDC", "COLt"];

export function armarSaldos(respuesta: RespuestaSaldos, tasaUsdColt: number, origenTasa: OrigenPrecio = "simulada"): Saldos {
  const saldos: Saldo[] = ORDEN.map((moneda) => {
    const disponible = respuesta.saldos.find((s) => s.moneda === moneda)?.disponible ?? 0;
    asegurarEntero(disponible, `El saldo ${moneda}`);
    return { moneda, disponible } as Saldo;
  });
  const usdc = saldos[0].disponible;
  const cop = saldos[1].disponible;
  // Monedas locales (MEXt…): se muestran con su moneda real y no suman al total en USD, porque no hay tasa.
  const locales = respuesta.saldos.filter((s) => !ORDEN.includes(s.moneda));
  locales.forEach((s) => asegurarEntero(s.disponible, `El saldo ${s.moneda}`));
  return {
    saldos: [...saldos, ...locales],
    totalEnUsd: usdc + coltACentavosUsd(cop, tasaUsdColt),
    tasaUsdColt,
    origenTasa,
    actualizado: respuesta.actualizado,
  };
}

/** Lee belo_get_balances y la tasa de belo_preview_swap, y arma los saldos. */
export async function leerSaldos(mcp: Pick<McpBelo, "saldos" | "tasaUsdColt">): Promise<Saldos> {
  const [respuesta, tasa] = await Promise.all([mcp.saldos(), mcp.tasaUsdColt()]);
  return armarSaldos(respuesta, tasa);
}

/** Modo real: saldos de la cuenta de Belo. Si el preview no da precio (por ejemplo, sin saldo), usa el simulado. */
export async function leerSaldosReales(
  real: Pick<McpBelo, "saldos" | "tasaUsdColt">,
  simulado: Pick<McpBelo, "tasaUsdColt">,
): Promise<Saldos> {
  const respuesta = await real.saldos();
  const tasaReal = await real.tasaUsdColt().catch(() => undefined); // sin saldo en USDC, Belo no cotiza (422)
  if (tasaReal !== undefined) return armarSaldos(respuesta, tasaReal, "real");
  return armarSaldos(respuesta, await simulado.tasaUsdColt(), "simulada");
}
