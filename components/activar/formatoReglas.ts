import type { Centavos } from "@/lib/contrato";
import { formatearUsd } from "@/lib/dinero/formato";

/** "25", "12,5" o "12.5" → número entre 0 y 100 con hasta 2 decimales, o null si no se entiende. */
export function leerPorcentaje(texto: string): number | null {
  const limpio = texto.trim().replace(/\s*%$/, "");
  if (!/^\d{1,3}(?:[.,]\d{1,2})?$/.test(limpio)) return null;
  const valor = Number(limpio.replace(",", "."));
  return valor <= 100 ? valor : null;
}

/** Centavos → texto editable sin la moneda: 120000 → "1.200"; 51404 → "514,04". */
export function montoEditable(centavos: Centavos): string {
  return formatearUsd(centavos).replace(/^USD /, "");
}

/** 25 → "25 %"; 12.5 → "12,5 %". */
export function formatearPorcentaje(valor: number): string {
  return `${String(valor).replace(".", ",")} %`;
}
