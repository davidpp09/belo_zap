// Arma los saldos que ve la persona. El total en USD lo calcula el código con la tasa simulada, nunca la UI.
import type { Saldo, Saldos } from "@/lib/contrato";
import { asegurarEntero } from "@/lib/dinero/centavos";
import { copACentavosUsd } from "@/lib/dinero/conversion";
import type { McpBelo, RespuestaSaldos } from "@/lib/mcp/tipos";

const ORDEN: Saldo["moneda"][] = ["USDC", "COP"];

export function armarSaldos(respuesta: RespuestaSaldos, tasaUsdCop: number): Saldos {
  const saldos: Saldo[] = ORDEN.map((moneda) => {
    const disponible = respuesta.saldos.find((s) => s.moneda === moneda)?.disponible ?? 0;
    asegurarEntero(disponible, `El saldo ${moneda}`);
    return { moneda, disponible } as Saldo;
  });
  const usdc = saldos[0].disponible;
  const cop = saldos[1].disponible;
  return {
    saldos,
    totalEnUsd: usdc + copACentavosUsd(cop, tasaUsdCop),
    tasaUsdCop,
    actualizado: respuesta.actualizado,
  };
}

/** Lee account.balances y la tasa del MCP y arma los saldos. */
export async function leerSaldos(mcp: Pick<McpBelo, "accountBalances" | "exchangeFx">): Promise<Saldos> {
  const [respuesta, { tasa }] = await Promise.all([mcp.accountBalances(), mcp.exchangeFx("USD/COP")]);
  return armarSaldos(respuesta, tasa);
}
