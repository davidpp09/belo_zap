import type { Saldo } from "@/lib/contrato";

// La lógica solo suma USDC y COLt (hay tasa para COLt). Las demás monedas no entran en totalEnUsd.
const SUMAN_AL_TOTAL: ReadonlySet<Saldo["moneda"]> = new Set(["USDC", "COLt"]);

/** Monedas con saldo que no están en el total en dólares: ["MEXt"]. */
export function monedasFueraDelTotal(saldos: Saldo[]): Saldo["moneda"][] {
  return saldos
    .filter((saldo) => saldo.disponible > 0 && !SUMAN_AL_TOTAL.has(saldo.moneda))
    .map((saldo) => saldo.moneda);
}
