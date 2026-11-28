// Cuánto apartar de cada cobro para llegar a la meta, y si con los promedios alcanza. Todo en centavos enteros.
import type { Centavos, PatronesFlujo, Reglas } from "@/lib/contrato";
import { dividirPiso } from "@/lib/dinero/centavos";
import { aplicarBps } from "@/lib/dinero/porcentaje";
import { validarReglas } from "@/lib/dinero/reglas";
import { diasEntre } from "./fechas";

export interface EntradaAporte {
  falta: Centavos;
  hoy: string;
  fechaLimite: string;
  patrones: PatronesFlujo;
  reglas: Reglas;
}

export interface Aporte {
  diasRestantes: number;
  cobrosEsperados: number;
  aportePorCobro: Centavos;
  capacidadMensual: number; // puede ser negativa: lo que queda al mes después de impuestos, ahorro, gastos fijos y gasto
  alcanzable: boolean;
}

const techo = (a: number, b: number) => dividirPiso(a + b - 1, b);

export function calcularAporte({ falta, hoy, fechaLimite, patrones, reglas }: EntradaAporte): Aporte {
  const r = validarReglas(reglas);
  const diasRestantes = Math.max(diasEntre(hoy, fechaLimite), 0);
  const ingreso = patrones.ingresoMensual;
  const capacidadMensual = ingreso - aplicarBps(ingreso, r.impuestosBps, "floor") - aplicarBps(ingreso, r.ahorroBps, "floor")
    - r.gastosFijosMes - patrones.gastoMensual;

  if (falta <= 0) return { diasRestantes, cobrosEsperados: 0, aportePorCobro: 0, capacidadMensual, alcanzable: true };

  const cobrosEsperados = diasRestantes === 0 ? 1
    : patrones.historialCorto ? Math.max(techo(diasRestantes, 30), 1)
    : Math.max(dividirPiso(Math.round(patrones.cobrosPorMes * 10) * diasRestantes, 300), 1);

  const alcanzable = diasRestantes > 0 && !patrones.historialCorto && capacidadMensual > 0
    && dividirPiso(capacidadMensual * diasRestantes, 30) >= falta;

  return { diasRestantes, cobrosEsperados, aportePorCobro: techo(falta, cobrosEsperados), capacidadMensual, alcanzable };
}
