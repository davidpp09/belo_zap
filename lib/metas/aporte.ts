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
  /**
   * El plan fijado al crear la meta. Sin él, cada cobro simulado cambia los patrones y el aporte se achica.
   * Los cobros esperados son los planeados menos los ya aportados, sin pasar de lo que da el calendario.
   */
  plan?: { cobrosPorMes: number; historialCorto: boolean; cobrosPlaneados: number; cobrosHechos: number };
}

export interface Aporte {
  diasRestantes: number;
  cobrosEsperados: number;
  aportePorCobro: Centavos;
  capacidadMensual: number; // puede ser negativa: lo que queda al mes después de impuestos, ahorro, gastos fijos y gasto
  alcanzable: boolean;
}

const techo = (a: number, b: number) => dividirPiso(a + b - 1, b);

/** Cobros que caben hasta la fecha según el ritmo (con historial corto, uno por mes). Nunca menos de 1. */
export function cobrosPorCalendario(diasRestantes: number, ritmo: { cobrosPorMes: number; historialCorto: boolean }): number {
  if (diasRestantes === 0) return 1;
  if (ritmo.historialCorto) return Math.max(techo(diasRestantes, 30), 1);
  return Math.max(dividirPiso(Math.round(ritmo.cobrosPorMes * 10) * diasRestantes, 300), 1);
}

export function calcularAporte({ falta, hoy, fechaLimite, patrones, reglas, plan }: EntradaAporte): Aporte {
  const r = validarReglas(reglas);
  const diasRestantes = Math.max(diasEntre(hoy, fechaLimite), 0);
  const ingreso = patrones.ingresoMensual;
  const capacidadMensual = ingreso - aplicarBps(ingreso, r.impuestosBps, "floor") - aplicarBps(ingreso, r.ahorroBps, "floor")
    - r.gastosFijosMes - patrones.gastoMensual;

  if (falta <= 0) return { diasRestantes, cobrosEsperados: 0, aportePorCobro: 0, capacidadMensual, alcanzable: true };

  const porCalendario = cobrosPorCalendario(diasRestantes, plan ?? patrones);
  const cobrosEsperados = plan ? Math.max(Math.min(porCalendario, plan.cobrosPlaneados - plan.cobrosHechos), 1) : porCalendario;

  const alcanzable = diasRestantes > 0 && !patrones.historialCorto && capacidadMensual > 0
    && dividirPiso(capacidadMensual * diasRestantes, 30) >= falta;

  return { diasRestantes, cobrosEsperados, aportePorCobro: techo(falta, cobrosEsperados), capacidadMensual, alcanzable };
}
