// Orquestador: recibe el evento, arma el plan y pasa por Explorer → Shadow → Juez.
// La IA (opcional) solo interpreta y redacta; los números y las decisiones salen del código.
import type { Centavos, Movimiento, PasoTraza, PropuestaReparto, Reglas } from "@/lib/contrato";
import { convertirEnColt } from "@/lib/dinero/conversion";
import { formatearUsd as usd } from "@/lib/dinero/formato";
import { calcularReparto } from "@/lib/dinero/reparto";
import type { Senal } from "@/lib/escudo/senales";
import * as t from "@/lib/explicacion/plantillas";
import { redactarConRespaldo } from "@/lib/ia/respaldo";
import type { ProveedorIa } from "@/lib/ia/tipos";
import type { CotizacionConversion, McpBelo } from "@/lib/mcp/tipos";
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
  aporteMeta?: { metaId: string; monto: Centavos }; // Metas: lo que se propone apartar de este cobro (sale de lo libre)
}

export { procesarEnvio } from "./envio";

export type ResultadoGranja =
  | { tipo: "propuesta"; propuesta: PropuestaReparto; traza: PasoTraza[]; cotizacion?: CotizacionConversion }
  | { tipo: "aviso"; cobro: Movimiento; explicacion: string; traza: PasoTraza[] }
  | { tipo: "escalado"; cobro: Movimiento; senales: Senal[]; explicacion: string; traza: PasoTraza[] };

export interface PropuestaConTraza {
  propuesta: PropuestaReparto;
  traza: PasoTraza[];
}

/** Las dos etapas seguidas (para pruebas y para quien no necesite la respuesta inmediata). */
export async function procesarCobro(cobroId: string, d: DepsGranja): Promise<ResultadoGranja> {
  const r = await procesarCobroRapido(cobroId, d);
  if (r.tipo !== "propuesta") return r;
  return { tipo: "propuesta", ...(await completarPropuestaConIa(r, d)) };
}

/** Segundo tiempo: la IA redacta, el Shadow valida. Solo cambia el texto, y solo si sigue pendiente. */
export async function completarPropuestaConIa(previa: PropuestaConTraza, d: DepsGranja): Promise<PropuestaConTraza> {
  const p = previa.propuesta;
  if (!d.ia || p.estado !== "pendiente") return previa;
  const redaccion = await redactarConRespaldo({
    tipo: "propuesta",
    plantilla: t.explicarPropuesta(p),
    hechos: hechosPropuesta(p, d.reglas),
    permitidos: permitidosPropuesta(p, d.reglas),
  }, d.ia);
  const paso = pasoTexto(redaccion);
  return { propuesta: { ...p, explicacion: redaccion.texto }, traza: paso ? [...previa.traza, paso] : previa.traza };
}

/** Primer tiempo: números y decisión por código, con la plantilla. No espera a la IA. */
export async function procesarCobroRapido(cobroId: string, d: DepsGranja): Promise<ResultadoGranja> {
  const traza: PasoTraza[] = [{ agente: "orquestador", accion: `Recibe el cobro ${cobroId} y arma el plan de reparto`, resultado: "ok" }];

  const h = (d.explorar ?? explorarCobro)(cobroId, await d.mcp.movimientos());
  traza.push({ agente: "explorer", accion: `Lee ${h.cobro.id}: ${usd(h.cobro.monto)}; ${usd(h.cubiertoMes)} ya convertidos este mes`, resultado: "ok" });

  const v = verificarCobro(h, await d.mcp.movimientos());
  traza.push({ agente: "shadow", accion: v.ok ? "Recalcula contra la fuente: coincide" : v.senales.map((s) => s.detalle).join(" "), resultado: v.ok ? "ok" : "riesgo" });

  const reparto = calcularReparto(h.cobro.monto, h.cubiertoMes, d.reglas, d.aporteMeta?.monto ?? 0);
  const decision = juzgarCobro(v, reparto);

  if (decision.decision === "escalar") {
    traza.push({ agente: "juez", accion: "Las cifras no coinciden: no propone y escala a la persona", resultado: "escalado" });
    return { tipo: "escalado", cobro: h.cobro, senales: decision.senales, explicacion: t.explicarEscalado(), traza };
  }
  if (decision.decision === "informar" || !reparto.aplica) {
    traza.push({ agente: "juez", accion: "Cobro bajo el umbral: solo informa", resultado: "ok" });
    return { tipo: "aviso", cobro: h.cobro, explicacion: t.explicarBajoUmbral(h.cobro.monto, d.reglas.umbralCobro), traza };
  }

  // Cotización real de Belo (belo_preview_swap): los COLt que se muestran son los que cotiza Belo.
  const cotizacion = reparto.convertir > 0 ? await d.mcp.pedirConversion(reparto.convertir) : undefined;
  const tasa = cotizacion?.tasa ?? (await d.mcp.tasaUsdColt());
  const base = {
    id: d.nuevoId("prop"),
    llaveIdempotencia: d.nuevaLlave(),
    estado: "creada" as const,
    cobro: h.cobro,
    reparto: { impuestos: reparto.impuestos, ahorro: reparto.ahorro, convertir: reparto.convertir, meta: reparto.meta, libre: reparto.libre },
    ...(reparto.meta > 0 && d.aporteMeta ? { metaId: d.aporteMeta.metaId } : {}),
    convertirEnColt: cotizacion?.recibeColt ?? convertirEnColt(reparto.convertir, tasa),
    origenCotizacion: "simulada" as const, // el servicio la marca "real" si el precio salió de Belo
    tasaUsdColt: tasa,
    fugaEvitada: reparto.fugaEvitada,
    faltaParaGastos: reparto.faltaParaGastos,
    evidencia: h.evidencia,
  };
  traza.push({ agente: "juez", accion: "Las reglas deciden: cumple, propone y pide aprobación. La IA no decide.", resultado: "ok" });
  const propuesta: PropuestaReparto = transicionar({ ...base, explicacion: t.explicarPropuesta(base) }, "pendiente");
  return { tipo: "propuesta", propuesta, traza, cotizacion };
}
