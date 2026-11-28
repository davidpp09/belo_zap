// Orquestador: recibe el evento, arma el plan y pasa por Explorer → Shadow → Juez.
// La IA (opcional) solo interpreta y redacta; los números y las decisiones salen del código.
import type { Movimiento, PasoTraza, PropuestaReparto, Reglas } from "@/lib/contrato";
import { convertirEnCop } from "@/lib/dinero/conversion";
import { formatearUsd as usd } from "@/lib/dinero/formato";
import { calcularReparto } from "@/lib/dinero/reparto";
import type { Senal } from "@/lib/escudo/senales";
import * as t from "@/lib/explicacion/plantillas";
import { redactarConRespaldo } from "@/lib/ia/respaldo";
import type { ProveedorIa } from "@/lib/ia/tipos";
import type { McpBelo } from "@/lib/mcp/tipos";
import { transicionar } from "@/lib/operaciones/estados";
import { explorarCobro } from "./explorer";
import { juzgarCobro } from "./juez";
import { hechosPropuesta, pasoTexto, permitidosPropuesta } from "./pasos-ia";
import { verificarCobro } from "./shadow";

export interface DepsGranja {
  mcp: McpBelo;
  reglas: Reglas;
  nuevoId: (prefijo: string) => string;
  nuevaLlave: () => string;
  explorar?: typeof explorarCobro; // inyectable para probar al Shadow
  ia?: ProveedorIa;                 // opcional: sin IA se usan el parser y las plantillas
}

export { procesarEnvio } from "./envio";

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
  traza.push({ agente: "juez", accion: "Las reglas deciden: cumple, propone y pide aprobación. La IA no decide.", resultado: "ok" });
  const redaccion = await redactarConRespaldo({
    tipo: "propuesta",
    plantilla: t.explicarPropuesta(base),
    hechos: hechosPropuesta(base, d.reglas),
    permitidos: permitidosPropuesta(base, d.reglas),
  }, d.ia);
  const paso = pasoTexto(redaccion);
  if (paso) traza.push(paso);
  const propuesta: PropuestaReparto = transicionar({ ...base, explicacion: redaccion.texto }, "pendiente");
  return { tipo: "propuesta", propuesta, traza };
}
