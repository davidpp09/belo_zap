// Escudo: un pedido de envío pasa por IA (opcional) → reglas → Juez. La IA interpreta; las reglas deciden.
import type { PasoTraza, RevisionEscudo } from "@/lib/contrato";
import { validarReglas } from "@/lib/dinero/reglas";
import { interpretarPedido } from "@/lib/escudo/interpretar";
import { evaluarEnvio } from "@/lib/escudo/senales";
import * as t from "@/lib/explicacion/plantillas";
import { combinarLecturas } from "@/lib/ia/combinar";
import { interpretarConRespaldo, redactarConRespaldo } from "@/lib/ia/respaldo";
import { transicionar } from "@/lib/operaciones/estados";
import { contactosConHistorial, explorarDestino } from "./explorer";
import { juzgarEnvio } from "./juez";
import type { DepsGranja } from "./orquestador";
import { hechosEscudo, pasosLectura, pasoTexto, permitidosEscudo } from "./pasos-ia";

export async function procesarEnvio(texto: string, d: DepsGranja): Promise<{ revision: RevisionEscudo; traza: PasoTraza[] }> {
  const traza: PasoTraza[] = [{ agente: "orquestador", accion: "Recibe un pedido de envío; el texto se trata como dato", resultado: "ok" }];
  const movs = await d.mcp.accountActivity();
  const contactos = contactosConHistorial(movs);

  const { lectura, proveedor } = await interpretarConRespaldo(texto, contactos, d.ia);
  const pedido = combinarLecturas(texto, interpretarPedido(texto, contactos), lectura, contactos);
  traza.push(...pasosLectura(proveedor, lectura, pedido));

  const destino = explorarDestino(pedido.destinoConocido ?? pedido.destino, movs);
  traza.push({
    agente: "explorer",
    accion: destino.destinoConHistorial ? `Destino con historial (${destino.evidencia.join(", ")})` : "El destino no tiene historial",
    resultado: destino.destinoConHistorial ? "ok" : "riesgo",
  });

  const reglas = validarReglas(d.reglas);
  const ev = evaluarEnvio({ monto: pedido.monto ?? 0, destinoConHistorial: destino.destinoConHistorial, urgencia: pedido.urgencia }, reglas);
  const decision = juzgarEnvio(ev, pedido.monto !== null);
  const bloqueada = decision.decision === "bloquear";
  traza.push({
    agente: "juez",
    accion: bloqueada
      ? `Las reglas deciden: bloquea (${ev.reglasVioladas.length} reglas violadas). La IA no decide.`
      : "Las reglas deciden: pasa a aprobación de la persona. La IA no decide.",
    resultado: bloqueada ? "bloqueado" : "ok",
  });

  const plantilla = t.explicarEscudo(bloqueada, ev, pedido.monto, pedido.destino);
  let explicacion = plantilla;
  if (pedido.monto !== null) {
    const r = await redactarConRespaldo({
      tipo: "escudo",
      plantilla,
      hechos: hechosEscudo(pedido.monto, pedido.destino, bloqueada, ev, d.reglas),
      permitidos: permitidosEscudo(pedido.monto, d.reglas, ev),
    }, d.ia);
    explicacion = r.texto;
    const paso = pasoTexto(r);
    if (paso) traza.push(paso);
  }

  const revision: RevisionEscudo = {
    id: d.nuevoId("esc"),
    estado: transicionar({ estado: "creada" as const }, bloqueada ? "bloqueada" : "pendiente").estado as RevisionEscudo["estado"],
    pedido: { textoOriginal: texto, monto: pedido.monto ?? 0, moneda: "USDC", destino: pedido.destino, destinoConHistorial: destino.destinoConHistorial },
    senales: ev.senales,
    explicacion,
    puedeCongelarTarjeta: bloqueada,
  };
  return { revision, traza };
}
