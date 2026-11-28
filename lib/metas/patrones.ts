// Patrones del historial, por código (nunca la IA): ingreso y gasto promedio por mes y cobros por mes.
// Gasto = envíos + pagos con tarjeta. Las conversiones a COLt no cuentan: ya son los gastos fijos de la regla.
import type { Movimiento, PatronesFlujo } from "@/lib/contrato";
import { dividirRedondeo } from "@/lib/dinero/centavos";
import { dia, diasEntre, restarDias } from "./fechas";

export const VENTANA_DIAS = 90;
export const DIAS_MINIMOS = 60; // con menos historial, el aporte no usa los promedios
const DIAS_MES = 30;

const enDolares = (m: Movimiento) => m.moneda === "USDC" || m.moneda === "USD";
const esGasto = (m: Movimiento) => m.tipo === "envio" || m.tipo === "pago_tarjeta";

export function calcularPatrones(movimientos: Movimiento[], hoy: string): PatronesFlujo {
  const usables = movimientos.filter(enDolares);
  if (usables.length === 0) {
    return { desde: dia(hoy), hasta: dia(hoy), dias: 0, ingresoMensual: 0, gastoMensual: 0, cobrosPorMes: 0, historialCorto: true, evidencia: [] };
  }
  const hasta = usables.map((m) => dia(m.fecha)).sort().at(-1)!;
  const limite = restarDias(hasta, VENTANA_DIAS);
  const ventana = usables.filter((m) => dia(m.fecha) >= limite && (m.tipo === "cobro" || esGasto(m)));
  const desde = ventana.map((m) => dia(m.fecha)).sort()[0] ?? hasta;
  const dias = diasEntre(desde, hasta);
  const divisor = Math.max(dias, 1);

  const cobros = ventana.filter((m) => m.tipo === "cobro");
  const ingreso = cobros.reduce((s, m) => s + m.monto, 0);
  const gasto = ventana.filter(esGasto).reduce((s, m) => s + m.monto, 0);

  return {
    desde,
    hasta,
    dias,
    ingresoMensual: dividirRedondeo(ingreso * DIAS_MES, divisor),
    gastoMensual: dividirRedondeo(gasto * DIAS_MES, divisor),
    cobrosPorMes: dividirRedondeo(cobros.length * DIAS_MES * 10, divisor) / 10,
    historialCorto: dias < DIAS_MINIMOS,
    evidencia: ventana.map((m) => m.id),
  };
}
