// Fórmula del PRD (sección 5). Determinista y en centavos: el LLM nunca calcula esto.
import type { Centavos, Reglas } from "@/lib/contrato";
import { asegurarEntero } from "./centavos";
import { aplicarBps } from "./porcentaje";
import { validarReglas } from "./reglas";

export interface RepartoAplicado {
  aplica: true;
  impuestos: Centavos;
  ahorro: Centavos;
  convertir: Centavos;
  meta: Centavos;
  libre: Centavos;
  noConvertido: Centavos;
  fugaEvitada: Centavos;
  faltaParaGastos: Centavos;
}

export interface RepartoNoAplica {
  aplica: false;
  motivo: "bajo_umbral";
}

export type ResultadoReparto = RepartoAplicado | RepartoNoAplica;

/**
 * @param cobro    monto del cobro en centavos
 * @param cubierto USD ya convertidos este mes para gastos fijos, en centavos
 * @param aporteMeta lo que se propone apartar para la meta activa (Metas). Sale de lo libre, nunca de los gastos fijos
 */
export function calcularReparto(cobro: Centavos, cubierto: Centavos, reglas: Reglas, aporteMeta: Centavos = 0): ResultadoReparto {
  asegurarEntero(cobro, "El cobro");
  asegurarEntero(cubierto, "Lo cubierto");
  asegurarEntero(aporteMeta, "El aporte a la meta");
  const r = validarReglas(reglas);

  if (cobro < r.umbralCobro) return { aplica: false, motivo: "bajo_umbral" };

  const impuestos = aplicarBps(cobro, r.impuestosBps, "floor");
  const ahorro = aplicarBps(cobro, r.ahorroBps, "floor");
  const restante = cobro - impuestos - ahorro;
  const pendienteMes = Math.max(r.gastosFijosMes - cubierto, 0);
  const convertir = Math.min(pendienteMes, restante);
  const meta = Math.min(aporteMeta, restante - convertir);
  const libre = restante - convertir - meta;
  const noConvertido = cobro - convertir;

  return {
    aplica: true,
    impuestos,
    ahorro,
    convertir,
    meta,
    libre,
    noConvertido,
    fugaEvitada: aplicarBps(noConvertido, r.spreadBps, "round"),
    faltaParaGastos: pendienteMes - convertir,
  };
}
