// Escudo en dos tiempos. 1) Al instante: las reglas deciden con el lector por reglas (la alerta no espera).
// 2) Después, si hay IA: interpreta y redacta. La IA puede endurecer la decisión, nunca ablandarla.
import type { PasoTraza, RevisionEscudo } from "@/lib/contrato";
import { validarReglas } from "@/lib/dinero/reglas";
import { formatearUsd as usd } from "@/lib/dinero/formato";
import { interpretarPedido } from "@/lib/escudo/interpretar";
import { evaluarEnvio, type EvaluacionEnvio } from "@/lib/escudo/senales";
import * as t from "@/lib/explicacion/plantillas";
import { combinarLecturas, type LecturaFinal } from "@/lib/ia/combinar";
import { interpretarConRespaldo, redactarConRespaldo } from "@/lib/ia/respaldo";
import { transicionar } from "@/lib/operaciones/estados";
import { contactosConHistorial, explorarDestino, type HallazgoDestino } from "./explorer";
import { juzgarEnvio } from "./juez";
import type { DepsGranja } from "./orquestador";
import { hechosEscudo, pasosLectura, pasoTexto, permitidosEscudo } from "./pasos-ia";

export interface RevisionConTraza {
  revision: RevisionEscudo;
  traza: PasoTraza[];
}

interface Evaluacion { lectura: LecturaFinal; destino: HallazgoDestino; ev: EvaluacionEnvio; bloqueada: boolean }

function evaluar(lectura: LecturaFinal, movs: Parameters<typeof explorarDestino>[1], d: DepsGranja): Evaluacion {
  const destino = explorarDestino(lectura.destinoConocido ?? lectura.destino, movs);
  const ev = evaluarEnvio({ monto: lectura.monto ?? 0, destinoConHistorial: destino.destinoConHistorial, urgencia: lectura.urgencia }, validarReglas(d.reglas));
  return { lectura, destino, ev, bloqueada: juzgarEnvio(ev, lectura.monto !== null).decision === "bloquear" };
}

function pedidoDe(texto: string, e: Evaluacion): RevisionEscudo["pedido"] {
  return { textoOriginal: texto, monto: e.lectura.monto ?? 0, moneda: "USDC", destino: e.lectura.destino, destinoConHistorial: e.destino.destinoConHistorial };
}

const describir = (l: LecturaFinal) => `${l.monto === null ? "sin monto legible" : usd(l.monto)} a ${l.destino}, ${l.urgencia ? "con" : "sin"} urgencia`;

/** Decisión inmediata, sin IA: es la que ve la persona en la alerta. */
export async function revisarEnvioRapido(texto: string, d: DepsGranja): Promise<RevisionConTraza> {
  const [movs, agenda] = await Promise.all([d.mcp.movimientos(), d.mcp.contactos()]); // historial y contactos reales
  const contactos = contactosConHistorial(movs, agenda);
  const e = evaluar(combinarLecturas(texto, interpretarPedido(texto, contactos), null, contactos), movs, d);
  const traza: PasoTraza[] = [
    { agente: "orquestador", accion: "Recibe un pedido de envío; el texto se trata como dato", resultado: "ok" },
    { agente: "explorer", accion: `Lectura inmediata con el lector por reglas: ${describir(e.lectura)}`, resultado: "ok" },
    {
      agente: "explorer",
      accion: e.destino.destinoConHistorial ? `Destino con historial (${e.destino.evidencia.join(", ")})` : "El destino no tiene historial",
      resultado: e.destino.destinoConHistorial ? "ok" : "riesgo",
    },
    {
      agente: "juez",
      accion: e.bloqueada
        ? `Las reglas deciden: bloquea (${e.ev.reglasVioladas.length} reglas violadas). La IA no decide.`
        : "Las reglas deciden: pasa a aprobación de la persona. La IA no decide.",
      resultado: e.bloqueada ? "bloqueado" : "ok",
    },
  ];
  const revision: RevisionEscudo = {
    id: d.nuevoId("esc"),
    llaveIdempotencia: d.nuevaLlave(),
    estado: transicionar({ estado: "creada" as const }, e.bloqueada ? "bloqueada" : "pendiente").estado as RevisionEscudo["estado"],
    pedido: pedidoDe(texto, e),
    senales: e.ev.senales,
    explicacion: t.explicarEscudo(e.bloqueada, e.ev, e.lectura.monto, e.lectura.destino),
    puedeCongelarTarjeta: e.bloqueada,
  };
  return { revision, traza };
}

/** Segundo tiempo: la IA interpreta (solo puede endurecer) y redacta; el Shadow valida el texto. */
export async function completarRevisionConIa(previa: RevisionConTraza, d: DepsGranja): Promise<RevisionConTraza> {
  if (!d.ia) return previa;
  const texto = previa.revision.pedido.textoOriginal;
  const [movs, agenda] = await Promise.all([d.mcp.movimientos(), d.mcp.contactos()]); // historial y contactos reales
  const contactos = contactosConHistorial(movs, agenda);
  const parser = interpretarPedido(texto, contactos);
  const { lectura, proveedor } = await interpretarConRespaldo(texto, contactos, d.ia);
  const conIa = evaluar(combinarLecturas(texto, parser, lectura, contactos), movs, d);
  const yaBloqueada = previa.revision.estado === "bloqueada";
  // Nunca ablandar: si las reglas ya bloquearon y la IA no, se queda la evaluación por reglas.
  const e = yaBloqueada && !conIa.bloqueada ? evaluar(combinarLecturas(texto, parser, null, contactos), movs, d) : conIa;
  const endurece = !yaBloqueada && e.bloqueada;

  const traza = [...previa.traza, ...pasosLectura(proveedor, lectura, conIa.lectura), {
    agente: "juez" as const,
    accion: endurece
      ? `Con la lectura de la IA, las reglas endurecen la decisión: bloquea (${e.ev.reglasVioladas.length} reglas violadas). La IA no decide.`
      : "La lectura de la IA no cambia la decisión de las reglas.",
    resultado: endurece ? ("bloqueado" as const) : ("ok" as const),
  }];

  let explicacion = t.explicarEscudo(e.bloqueada, e.ev, e.lectura.monto, e.lectura.destino);
  if (e.lectura.monto !== null) {
    const r = await redactarConRespaldo({
      tipo: "escudo",
      plantilla: explicacion,
      hechos: hechosEscudo(e.lectura.monto, e.lectura.destino, e.bloqueada, e.ev, d.reglas),
      permitidos: permitidosEscudo(e.lectura.monto, d.reglas, e.ev),
    }, d.ia);
    explicacion = r.texto;
    const paso = pasoTexto(r);
    if (paso) traza.push(paso);
  }

  const estado = endurece ? transicionar(previa.revision, "bloqueada").estado : previa.revision.estado;
  const revision: RevisionEscudo = {
    ...previa.revision,
    estado: estado as RevisionEscudo["estado"],
    pedido: pedidoDe(texto, e),
    senales: e.ev.senales,
    explicacion,
    puedeCongelarTarjeta: e.bloqueada,
  };
  return { revision, traza };
}

/** Las dos etapas seguidas (para pruebas y para quien no necesite la respuesta inmediata). */
export async function procesarEnvio(texto: string, d: DepsGranja): Promise<RevisionConTraza> {
  return completarRevisionConIa(await revisarEnvioRapido(texto, d), d);
}
