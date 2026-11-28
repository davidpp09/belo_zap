// El MCP real manda montos y precios como texto, a veces con muchos decimales ("19.916675211363169772").
// Conversión exacta con BigInt, sin pasar por float; redondeo de la mitad hacia arriba.
import { asegurarEntero } from "@/lib/dinero/centavos";

const DECIMAL = /^(\d+)(?:\.(\d+))?$/;

/** "1.004183" con 2 decimales → 100n (centésimos). Lanza si no es un decimal positivo. */
export function aEscalado(texto: string, decimales: number): bigint {
  const m = DECIMAL.exec(texto.trim());
  if (!m) throw new RangeError(`Monto inválido del MCP: "${texto}"`);
  const frac = m[2] ?? "";
  const base = BigInt(m[1] + frac.slice(0, decimales).padEnd(decimales, "0"));
  return Number(frac[decimales] ?? "0") >= 5 ? base + 1n : base;
}

/** 4800000n con 2 decimales → "48000.00" */
export function escaladoATexto(valor: bigint, decimales: number): string {
  const s = valor.toString().padStart(decimales + 1, "0");
  return decimales === 0 ? s : `${s.slice(0, -decimales)}.${s.slice(-decimales)}`;
}

const aNumero = (v: bigint, nombre: string) => asegurarEntero(Number(v), nombre);

/** "514.04" → 51404 (centésimos). Más decimales se redondean al centésimo. */
export const textoACentesimos = (texto: string): number => aNumero(aEscalado(texto, 2), "El monto del MCP");

/** 51404 → "514.04" */
export const centesimosATexto = (valor: number): string => escaladoATexto(BigInt(asegurarEntero(valor, "El monto")), 2);

/** "4800000.50" → 4800001 COLt enteros. */
export const textoAColt = (texto: string): number => aNumero(aEscalado(texto, 0), "Los COLt");

export const coltATexto = (colt: number) => centesimosATexto(asegurarEntero(colt, "Los COLt") * 100);

/** Precio con muchos decimales → tasa con 2 decimales, para estimaciones (convertirEnColt la acepta así). */
export const precioATasa = (price: string): number => textoACentesimos(price) / 100;
