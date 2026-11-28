// Orquestador: recibe el evento, arma el plan y pasa por Explorer → Shadow → Juez.
import type { Movimiento, PasoTraza, PropuestaReparto, Reglas, RevisionEscudo } from "@/lib/contrato";
import { convertirEnCop } from "@/lib/dinero/conversion";
import { formatearUsd as usd } from "@/lib/dinero/formato";
import { validarReglas } from "@/lib/dinero/reglas";
import { calcularReparto } from "@/lib/dinero/reparto";
import { interpretarPedido } from "@/lib/escudo/interpretar";
import { evaluarEnvio, hayUrgencia, type Senal } from "@/lib/escudo/senales";
import * as t from "@/lib/explicacion/plantillas";
import type { McpBelo } from "@/lib/mcp/tipos";
import { transicionar } from "@/lib/operaciones/estados";
import { contactosConHistorial, explorarCobro, explorarDestino } from "./explorer";
import { juzgarCobro, juzgarEnvio } from "./juez";
import { verificarCobro } from "./shadow";

export interface DepsGranja {
  mcp: McpBelo;
  reglas: Reglas;
  nuevoId: (prefijo: string) => string;
  nuevaLlave: () => string;
  explorar?: typeof explorarCobro; // inyectable para probar al Shadow
}

export type ResultadoGranja =
  | { tipo: "propuesta"; propuesta: PropuestaReparto; traza: PasoTraza[] }
  | { tipo: "aviso"; cobro: Movimiento; explicacion: string; traza: PasoTraza[] }
  | { tipo: "escalado"; cobro: Movimiento; senales: Senal[]; explicacion: string; traza: PasoTraza[] };

export async function procesarCobro(cobroId: string, d: DepsGranja): Promise<ResultadoGranja> {
  const traza: PasoTraza[] = [{ agente: "orquestador", accion: `Recibe el cobro ${cobroId} y arma el plan de reparto`, resultado: "ok" }];

  const h = (d.explorar ?? explorarCobro)(cobroId, await d.mcp.accountActivity());
  traza.push({ agente: "explorer", accion: `Lee ${h.cobro.id}: ${usd(h.cobro.monto)}; ${usd(h.cubiertoMes)} ya convertidos este mes`, resultado: "ok" });

  const v = verificarCobro(h, await d.mcp.accountActivity());
  traza.push({ agente: "shadow", accion: v.ok ? "Recalcula contra la fuente: coincide" : v.senales.map((s) => s.detalle).join(" "), resultado: v.ok ? "ok" : "riesgo" });

  const reparto = calcularReparto(h.cobro.monto, h.cubiertoMes, d.reglas);
  const decision = juzgarCobro(v, reparto);

  if (decision.decision === "escalar") {
    traza.push({ agente: "juez", accion: "Las cifras no coinciden: no propone y escala a la persona", resultado: "escalado" });
    return { tipo: "escalado", cobro: h.cobro, senales: decision.senales, explicacion: t.explicarEscalado(), traza };
  }
  if (decision.decision === "informar" || !reparto.aplica) {
    traza.push({ agente: "juez", accion: "Cobro bajo el umbral: solo informa", resultado: "ok" });
    return { tipo: "aviso", cobro: h.cobro, explicacion: t.explicarBajoUmbral(h.cobro.monto, d.reglas.umbralCobro), traza };
  }

  const { tasa } = await d.mcp.exchangeFx("USD/COP");
  const base = {
    id: d.nuevoId("prop"),
    llaveIdempotencia: d.nuevaLlave(),
    estado: "creada" as const,
    cobro: h.cobro,
    reparto: { impuestos: reparto.impuestos, ahorro: reparto.ahorro, convertir: reparto.convertir, libre: reparto.libre },
    convertirEnCop: convertirEnCop(reparto.convertir, tasa),
    tasaUsdCop: tasa,
    fugaEvitada: reparto.fugaEvitada,
    faltaParaGastos: reparto.faltaParaGastos,
    evidencia: h.evidencia,
  };
  const propuesta: PropuestaReparto = transicionar({ ...base, explicacion: t.explicarPropuesta(base) }, "pendiente");
  traza.push({ agente: "juez", accion: "Cumple las reglas: propone y pide aprobación", resultado: "ok" });
  return { tipo: "propuesta", propuesta, traza };
}

export async function procesarEnvio(texto: string, d: DepsGranja): Promise<{ revision: RevisionEscudo; traza: PasoTraza[] }> {
  const traza: PasoTraza[] = [{ agente: "orquestador", accion: "Recibe un pedido de envío; el texto se trata como dato", resultado: "ok" }];
  const movs = await d.mcp.accountActivity();
  const pedido = interpretarPedido(texto, contactosConHistorial(movs));
  const destino = explorarDestino(pedido.destinoConocido ?? pedido.destino, movs);
  const urgencia = hayUrgencia(texto);
  traza.push({
    agente: "explorer",
    accion: destino.destinoConHistorial ? `Destino con historial (${destino.evidencia.join(", ")})` : "El destino no tiene historial",
    resultado: destino.destinoConHistorial ? "ok" : "riesgo",
  });

  const ev = evaluarEnvio({ monto: pedido.monto ?? 0, destinoConHistorial: destino.destinoConHistorial, urgencia }, validarReglas(d.reglas));
  const decision = juzgarEnvio(ev, pedido.monto !== null);
  const bloqueada = decision.decision === "bloquear";
  traza.push({
    agente: "juez",
    accion: bloqueada ? `Bloquea: ${ev.reglasVioladas.length} reglas violadas` : "Pasa a aprobación de la persona",
    resultado: bloqueada ? "bloqueado" : "ok",
  });

  const revision: RevisionEscudo = {
    id: d.nuevoId("esc"),
    estado: transicionar({ estado: "creada" as const }, bloqueada ? "bloqueada" : "pendiente").estado as RevisionEscudo["estado"],
    pedido: { textoOriginal: texto, monto: pedido.monto ?? 0, moneda: "USDC", destino: pedido.destino, destinoConHistorial: destino.destinoConHistorial },
    senales: ev.senales,
    explicacion: t.explicarEscudo(bloqueada, ev, pedido.monto, pedido.destino),
    puedeCongelarTarjeta: bloqueada,
  };
  return { revision, traza };
}
