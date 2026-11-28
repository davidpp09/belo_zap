import type { Centavos } from "@/lib/contrato";
import { asegurarEntero, dividirRedondeo, multiplicarSeguro } from "./centavos";
import { aCentesimos } from "./porcentaje";

/**
 * Pesos que recibe la persona: USD × tasa, sin spread, redondeado al peso.
 * @param centavosUsd monto en centavos de USD
 * @param tasa        pesos por dólar, con hasta 2 decimales
 */
export function convertirEnCop(centavosUsd: Centavos, tasa: number): number {
  asegurarEntero(centavosUsd, "El monto a convertir");
  const tasaCentesimos = aCentesimos(tasa, "La tasa");
  if (tasaCentesimos <= 0) throw new RangeError("La tasa debe ser positiva");
  // centavos × (tasa × 100) / 10.000 = pesos
  return dividirRedondeo(multiplicarSeguro(centavosUsd, tasaCentesimos), 10_000);
}
