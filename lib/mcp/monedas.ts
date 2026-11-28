// Monedas que la demo sabe mostrar con exactitud y en qué unidad entera va cada una.
// BTC, ETH y SOL quedan fuera: con centésimos se perderían decimales y el número sería falso.
import type { Moneda, MonedaLocal } from "@/lib/contrato";
import { textoACentesimos, textoAColt } from "./belo/decimales";

export const MONEDAS_LOCALES: readonly MonedaLocal[] = ["MEXt", "ARGt", "BRAt", "CHLt", "BOLt", "PERt", "USDT"];

const conocidas: ReadonlySet<string> = new Set<string>(["USDC", "COLt", ...MONEDAS_LOCALES]);

/** La moneda tal cual la manda Belo, o null si la demo no la muestra. Nunca se asume USD. */
export function monedaDe(codigo: unknown): Exclude<Moneda, "USD"> | null {
  return typeof codigo === "string" && conocidas.has(codigo) ? (codigo as Exclude<Moneda, "USD">) : null;
}

export function esMonedaLocal(moneda: string): moneda is MonedaLocal {
  return (MONEDAS_LOCALES as readonly string[]).includes(moneda);
}

/** Texto de Belo → entero en la unidad del contrato: COLt en unidades, el resto en centésimos. */
export function montoEnUnidad(moneda: Exclude<Moneda, "USD">, texto: string): number {
  return moneda === "COLt" ? textoAColt(texto) : textoACentesimos(texto);
}
