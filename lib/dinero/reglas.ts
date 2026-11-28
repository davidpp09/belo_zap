import type { Centavos, Reglas } from "@/lib/contrato";
import { asegurarEntero } from "./centavos";
import { BPS_TOTAL, pctABps, type Bps } from "./porcentaje";

/** Reglas ya validadas, con porcentajes en puntos básicos enteros. */
export interface ReglasBps {
  umbralCobro: Centavos;
  impuestosBps: Bps;
  ahorroBps: Bps;
  gastosFijosMes: Centavos;
  escudoMaxDestinoNuevo: Centavos;
  escudoUrgencia: boolean;
  spreadBps: Bps;
}

/** Valida las reglas en código (nunca en el prompt) y las pasa a bps. Lanza si son inválidas. */
export function validarReglas(r: Reglas): ReglasBps {
  const impuestosBps = pctABps(r.impuestosPct);
  const ahorroBps = pctABps(r.ahorroPct);
  if (impuestosBps + ahorroBps > BPS_TOTAL) {
    throw new RangeError("Impuestos y ahorro juntos no pueden superar el 100 %");
  }
  return {
    umbralCobro: asegurarEntero(r.umbralCobro, "El umbral de cobro"),
    impuestosBps,
    ahorroBps,
    gastosFijosMes: asegurarEntero(r.gastosFijosMes, "Los gastos fijos"),
    escudoMaxDestinoNuevo: asegurarEntero(r.escudoMaxDestinoNuevo, "El límite a destinos nuevos"),
    escudoUrgencia: r.escudoUrgencia === true,
    spreadBps: pctABps(r.spreadSimuladoPct),
  };
}
