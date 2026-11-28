// Reglas para ejecutar un envío aprobado: revisar con las reglas vigentes, ejecutar con reintentos y aplicar.
import type { PasoTraza, Reglas, RevisionEscudo } from "@/lib/contrato";
import { formatearUsd as usd } from "@/lib/dinero/formato";
import { validarReglas } from "@/lib/dinero/reglas";
import { evaluarEnvio, hayUrgencia } from "@/lib/escudo/senales";
import * as t from "@/lib/explicacion/plantillas";
import type { McpBelo } from "@/lib/mcp/tipos";
import { transicionar } from "@/lib/operaciones/estados";
import { ejecutarConReintentos } from "@/lib/operaciones/reintentos";
import type { Ejecucion, FalloEnCola } from "@/lib/persistencia/estado";

/** Revisa el envío con las reglas de hoy. Si ya no las cumple, lo devuelve bloqueado con su paso de traza. */
export function bloquearSiYaNoCumple(rev: RevisionEscudo, reglas: Reglas): { revision: RevisionEscudo; paso: PasoTraza } | null {
  const urgencia = rev.senales.some((s) => s.tipo === "urgencia") || hayUrgencia(rev.pedido.textoOriginal);
  const ev = evaluarEnvio({ monto: rev.pedido.monto, destinoConHistorial: rev.pedido.destinoConHistorial, urgencia }, validarReglas(reglas));
  if (ev.reglasVioladas.length === 0) return null;
  return {
    revision: {
      ...transicionar(rev, "bloqueada"),
      senales: ev.senales,
      puedeCongelarTarjeta: true,
      explicacion: t.explicarEnvioBloqueadoAlAprobar(ev.reglasVioladas.length),
    },
    paso: {
      agente: "juez",
      accion: `Al aprobar, las reglas vigentes ya no permiten este envío: bloquea (${ev.reglasVioladas.length} reglas violadas). No se envió nada.`,
      resultado: "bloqueado",
    },
  };
}

/** transaction.approve + transfer.send con reintentos y siempre la misma llave. */
export async function ejecutarEnvio(mcp: McpBelo, rev: RevisionEscudo, dormir?: (ms: number) => Promise<void>): Promise<Ejecucion> {
  const llave = rev.llaveIdempotencia;
  const r = await ejecutarConReintentos(async () => {
    await mcp.transactionApprove({ llaveIdempotencia: llave, operacionId: rev.id });
    return mcp.transferSend({ llaveIdempotencia: llave, monto: rev.pedido.monto, destino: rev.pedido.destino });
  }, { dormir });
  if (r.estado === "confirmada") return { operacionId: rev.id, llave, estado: "confirmada", intentos: r.intentos, detalle: r.valor.movimientoId };
  return { operacionId: rev.id, llave, estado: r.estado, intentos: r.intentos, detalle: r.error };
}

/** Pasa la revisión al estado de la ejecución, con su explicación, su paso de traza y la cola de fallos al día. */
export function aplicarEjecucionEnvio(rev: RevisionEscudo, ej: Ejecucion, cola: FalloEnCola[]) {
  const sinEsta = cola.filter((f) => f.llave !== ej.llave);
  const base = { ...transicionar(rev, ej.estado), puedeCongelarTarjeta: false };
  const { monto, destino } = rev.pedido;
  if (ej.estado === "confirmada") {
    return {
      revision: { ...base, explicacion: t.explicarEnvioConfirmado(monto, destino) },
      paso: { agente: "persona", accion: `Andrea aprueba el envío: ${usd(monto)} a ${destino} (${ej.detalle})`, resultado: "ok" } as PasoTraza,
      fallos: sinEsta,
    };
  }
  const explicacion = ej.estado === "desconocida" ? t.explicarDesconocida() : t.explicarFallida(ej.detalle ?? "error");
  return {
    revision: { ...base, explicacion },
    paso: { agente: "persona", accion: `Andrea aprueba el envío; quedó ${ej.estado}: ${ej.detalle ?? ""}`, resultado: "riesgo" } as PasoTraza,
    fallos: [...sinEsta, { operacionId: rev.id, llave: ej.llave, estado: ej.estado, motivo: ej.detalle ?? "" } as FalloEnCola],
  };
}
