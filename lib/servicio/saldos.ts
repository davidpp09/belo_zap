// Arma los saldos que ve la persona. El total en USD lo calcula el código con la tasa simulada, nunca la UI.
import type { Saldo, Saldos } from "@/lib/contrato";
import { asegurarEntero } from "@/lib/dinero/centavos";
import { coltACentavosUsd } from "@/lib/dinero/conversion";
import type { McpBelo, RespuestaSaldos } from "@/lib/mcp/tipos";

const ORDEN: Saldo["moneda"][] = ["USDC", "COLt"];

export function armarSaldos(respuesta: RespuestaSaldos, tasaUsdColt: number): Saldos {
  const saldos: Saldo[] = ORDEN.map((moneda) => {
    const disponible = respuesta.saldos.find((s) => s.moneda === moneda)?.disponible ?? 0;
    asegurarEntero(disponible, `El saldo ${moneda}`);
    return { moneda, disponible } as Saldo;
  });
  const usdc = saldos[0].disponible;
  const cop = saldos[1].disponible;
  return {
    saldos,
    totalEnUsd: usdc + coltACentavosUsd(cop, tasaUsdColt),
    tasaUsdColt,
    actualizado: respuesta.actualizado,
  };
}

/** Lee belo_get_balances y la tasa de belo_preview_swap, y arma los saldos. */
export async function leerSaldos(mcp: Pick<McpBelo, "saldos" | "tasaUsdColt">): Promise<Saldos> {
  const [respuesta, tasa] = await Promise.all([mcp.saldos(), mcp.tasaUsdColt()]);
  return armarSaldos(respuesta, tasa);
}
