import { asegurarEntero, dividirPiso, dividirRedondeo, multiplicarSeguro } from "./centavos";

export type Bps = number; // puntos básicos: 1 % = 100 bps
export const BPS_TOTAL = 10_000;

/** Pasa un número con hasta 2 decimales a su versión ×100 entera, o lanza. */
export function aCentesimos(valor: number, nombre: string): number {
  if (!Number.isFinite(valor)) throw new RangeError(`${nombre} no es un número válido`);
  const entero = Math.round(valor * 100);
  if (Math.abs(valor * 100 - entero) > 1e-6) {
    throw new RangeError(`${nombre} admite como máximo 2 decimales (recibido: ${valor})`);
  }
  return entero;
}

/** 25 → 2500 bps; 1.5 → 150 bps. Solo 0–100 % con hasta 2 decimales. */
export function pctABps(pct: number): Bps {
  const bps = aCentesimos(pct, "El porcentaje");
  if (bps < 0 || bps > BPS_TOTAL) {
    throw new RangeError(`El porcentaje debe estar entre 0 y 100 (recibido: ${pct})`);
  }
  return bps;
}

/** monto × bps / 10.000, en enteros. "floor" trunca; "round" redondea la mitad hacia arriba. */
export function aplicarBps(monto: number, bps: Bps, modo: "floor" | "round"): number {
  asegurarEntero(monto, "El monto");
  asegurarEntero(bps, "Los puntos básicos");
  const producto = multiplicarSeguro(monto, bps);
  return modo === "floor" ? dividirPiso(producto, BPS_TOTAL) : dividirRedondeo(producto, BPS_TOTAL);
}
