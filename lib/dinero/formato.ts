import type { Centavos, Moneda } from "@/lib/contrato";
import { asegurarEntero } from "./centavos";
import { aCentesimos } from "./porcentaje";

function separarMiles(entero: number): string {
  return String(entero).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** 300000 → "USD 3.000"; 200003 → "USD 2.000,03". */
export function formatearUsd(centavos: Centavos): string {
  asegurarEntero(centavos, "El monto");
  const enteros = (centavos - (centavos % 100)) / 100;
  const resto = centavos % 100;
  const decimales = resto === 0 ? "" : `,${String(resto).padStart(2, "0")}`;
  return `USD ${separarMiles(enteros)}${decimales}`;
}

/** 4800000 → "COLt 4.800.000" (pesos enteros). */
export function formatearColt(pesos: number): string {
  asegurarEntero(pesos, "El monto en pesos");
  return `COLt ${separarMiles(pesos)}`;
}

/**
 * Cualquier monto del contrato con su moneda real: COLt en unidades, el resto en centésimos.
 * 10000 MEXt → "MEXt 100"; 2550 USDC → "USDC 25,50". Para la UI: nunca asumir USD.
 */
export function formatearMoneda(monto: number, moneda: Moneda): string {
  if (moneda === "COLt") return formatearColt(monto);
  return formatearUsd(monto).replace(/^USD /, `${moneda} `);
}

/** Tasa con hasta 2 decimales en formato es-CO: 4000 → "4.000"; 3987.55 → "3.987,55". */
export function formatearTasa(tasa: number): string {
  return formatearUsd(aCentesimos(tasa, "La tasa")).replace(/^USD /, "");
}
