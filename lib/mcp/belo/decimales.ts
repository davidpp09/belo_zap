// El MCP real manda montos como texto con decimales. Conversión exacta, sin pasar por float.
import { asegurarEntero } from "@/lib/dinero/centavos";

const DECIMAL = /^(\d+)(?:\.(\d{1,2}))?$/;

/** "514.04" → 51404 (centésimos). Lanza si no es un decimal positivo con hasta 2 decimales. */
export function textoACentesimos(texto: string): number {
  const m = DECIMAL.exec(texto.trim());
  if (!m) throw new RangeError(`Monto inválido del MCP: "${texto}"`);
  const valor = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return asegurarEntero(valor, "El monto del MCP");
}

/** 51404 → "514.04" */
export function centesimosATexto(valor: number): string {
  asegurarEntero(valor, "El monto");
  return `${Math.trunc(valor / 100)}.${String(valor % 100).padStart(2, "0")}`;
}

/** "412000.00" → 412000 COLt enteros (redondea los centavos de COLt, si llegan, la mitad hacia arriba). */
export function textoAColt(texto: string): number {
  const c = textoACentesimos(texto);
  return (c - (c % 100)) / 100 + (c % 100 >= 50 ? 1 : 0);
}

export const coltATexto = (colt: number) => centesimosATexto(asegurarEntero(colt, "Los COLt") * 100);
