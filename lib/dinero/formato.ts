import type { Centavos } from "@/lib/contrato";
import { asegurarEntero } from "./centavos";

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
