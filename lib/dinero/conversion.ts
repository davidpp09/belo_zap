import type { Centavos, PesosCop } from "@/lib/contrato";
import { asegurarEntero, dividirRedondeo, multiplicarSeguro } from "./centavos";
import { aCentesimos } from "./porcentaje";

function tasaEnCentesimos(tasa: number): number {
  const t = aCentesimos(tasa, "La tasa");
  if (t <= 0) throw new RangeError("La tasa debe ser positiva");
  return t;
}

/**
 * Centavos de USD que equivalen a unos pesos: COP ÷ tasa, sin spread, redondeado al centavo.
 * Se usa solo para mostrar el total; no mueve dinero.
 */
export function copACentavosUsd(pesos: PesosCop, tasa: number): Centavos {
  asegurarEntero(pesos, "Los pesos");
  // pesos × 10.000 / (tasa × 100) = centavos
  return dividirRedondeo(multiplicarSeguro(pesos, 10_000), tasaEnCentesimos(tasa));
}

/**
 * Pesos que recibe la persona: USD × tasa, sin spread, redondeado al peso.
 * @param centavosUsd monto en centavos de USD
 * @param tasa        pesos por dólar, con hasta 2 decimales
 */
export function convertirEnCop(centavosUsd: Centavos, tasa: number): number {
  asegurarEntero(centavosUsd, "El monto a convertir");
  // centavos × (tasa × 100) / 10.000 = pesos
  return dividirRedondeo(multiplicarSeguro(centavosUsd, tasaEnCentesimos(tasa)), 10_000);
}
