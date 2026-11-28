// Lo que la granja necesita para usar la IA con control: qué cifras puede mencionar,
// qué hechos se le pasan y cómo queda en la traza lo que hizo la IA y lo que decidieron las reglas.
import type { Centavos, PasoTraza, PropuestaReparto, Reglas } from "@/lib/contrato";
import { formatearColt, formatearUsd as usd } from "@/lib/dinero/formato";
import { pctABps } from "@/lib/dinero/porcentaje";
import type { EvaluacionEnvio } from "@/lib/escudo/senales";
import type { LecturaFinal } from "@/lib/ia/combinar";
import type { ResultadoRedaccion } from "@/lib/ia/respaldo";
import type { InterpretacionIa } from "@/lib/ia/tipos";

type BasePropuesta = Omit<PropuestaReparto, "explicacion" | "estado">;

const pct = (n: number) => `${String(n).replace(".", ",")} %`;

/** Cifras (en centésimos) que un texto sobre la propuesta puede mencionar. */
export function permitidosPropuesta(p: BasePropuesta, r: Reglas): number[] {
  const { impuestos, ahorro, convertir, libre } = p.reparto;
  return [
    p.cobro.monto, impuestos, ahorro, convertir, libre, p.reparto.meta, p.cobro.monto - convertir, p.faltaParaGastos,
    p.convertirEnColt * 100, p.tasaUsdColt * 100,
    pctABps(r.impuestosPct), pctABps(r.ahorroPct), pctABps(r.spreadSimuladoPct),
  ];
}

export function hechosPropuesta(p: BasePropuesta, r: Reglas): Record<string, string> {
  const h: Record<string, string> = {
    cobro: usd(p.cobro.monto),
    impuestos: `${usd(p.reparto.impuestos)} (${pct(r.impuestosPct)}, queda en USDC)`,
    ahorro: `${usd(p.reparto.ahorro)} (${pct(r.ahorroPct)}, queda en USDC)`,
    convertir_a_colt: `${usd(p.reparto.convertir)} = ${formatearColt(p.convertirEnColt)}`,
    libre_en_usdc: usd(p.reparto.libre),
    siguen_en_dolares_en_belo: usd(p.cobro.monto - p.reparto.convertir),
    estado: "propuesta pendiente de aprobación; todavía no se movió dinero",
  };
  if (p.faltaParaGastos > 0) h.falta_para_gastos_del_mes = usd(p.faltaParaGastos);
  if (p.reparto.meta > 0) h.aparta_para_tu_meta = `${usd(p.reparto.meta)} (queda en USDC en la cuenta de Belo Zap, simulada)`;
  return h;
}

export function permitidosEscudo(monto: Centavos, r: Reglas, ev: EvaluacionEnvio): number[] {
  return [monto, r.escudoMaxDestinoNuevo, ev.reglasVioladas.length * 100, ev.senales.length * 100];
}

export function hechosEscudo(monto: Centavos, destino: string, bloqueada: boolean, ev: EvaluacionEnvio, r: Reglas): Record<string, string> {
  return {
    monto: usd(monto),
    destino,
    decision: bloqueada ? "bloqueado por las reglas; no se movió nada" : "pendiente de aprobación de la persona",
    reglas_violadas: String(ev.reglasVioladas.length),
    limite_destino_nuevo: usd(r.escudoMaxDestinoNuevo),
    senales: ev.senales.map((s) => s.tipo).join(", ") || "ninguna",
  };
}

function describirLectura(l: InterpretacionIa): string {
  const monto = l.montoUsd === null ? "sin monto" : `USD ${String(l.montoUsd).replace(".", ",")}`;
  const destino = l.destinoTipo === "contacto" ? `contacto ${l.contacto ?? "?"}` : l.destinoTipo === "cuenta_nueva" ? "cuenta nueva" : "destino desconocido";
  return `${monto}, ${destino}, ${l.urgencia ? "con" : "sin"} urgencia`;
}

/** Pasos de la traza: qué leyó la IA y qué lectura tomaron las reglas. */
export function pasosLectura(proveedor: string | null, lectura: InterpretacionIa | null, final: LecturaFinal): PasoTraza[] {
  const ia: PasoTraza = !proveedor
    ? { agente: "explorer", accion: "Sin IA configurada: se usó el lector por reglas", resultado: "ok" }
    : lectura
      ? { agente: "explorer", accion: `IA (${proveedor}) leyó el pedido: ${describirLectura(lectura)}`, resultado: "ok" }
      : { agente: "explorer", accion: `IA (${proveedor}) no respondió: se usó el lector por reglas`, resultado: "ok" };
  const monto = final.monto === null ? "sin monto legible" : usd(final.monto);
  const notas = final.discrepancias.length ? ` Discrepancias: ${final.discrepancias.join("; ")}.` : "";
  return [ia, {
    agente: "explorer",
    accion: `Lectura que usan las reglas: ${monto} a ${final.destino}, ${final.urgencia ? "con" : "sin"} urgencia.${notas}`,
    resultado: final.discrepancias.length ? "riesgo" : "ok",
  }];
}

/** Paso del Shadow sobre el texto redactado, o null si no hubo IA. */
export function pasoTexto(r: ResultadoRedaccion): PasoTraza | null {
  if (!r.proveedor) return null;
  if (r.fuente === "ia") return { agente: "shadow", accion: `Valida el texto de la IA (${r.proveedor}): solo usa cifras calculadas`, resultado: "ok" };
  return { agente: "shadow", accion: `Descarta el texto de la IA (${r.proveedor}): ${r.motivo}; usa la plantilla`, resultado: "riesgo" };
}
