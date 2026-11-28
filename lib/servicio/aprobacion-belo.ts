// Segundo paso del flujo real de Belo, para propuestas y envíos:
// esperando_aprobacion → (código del correo) → procesando → (belo_get_transaction) → confirmada | fallida | cancelada.
import type { OperacionAprobable, PasoTraza, PropuestaReparto, RevisionEscudo } from "@/lib/contrato";
import * as t from "@/lib/explicacion/plantillas";
import type { DepsGranja } from "@/lib/granja/orquestador";
import { mensajeParaPersona } from "@/lib/mcp/errores";
import type { EstadoBelo } from "@/lib/mcp/tipos";
import { transicionar } from "@/lib/operaciones/estados";
import type { EstadoApp } from "@/lib/persistencia/estado";

interface Contexto {
  estado: () => EstadoApp;
  deps: () => DepsGranja;
  guardar: () => void;
}

type Operacion = { tipo: "propuesta"; datos: PropuestaReparto } | { tipo: "envio"; datos: RevisionEscudo };

const ALCANCIAS = "Impuestos y ahorro quedan apartados en USDC (simulado: el MCP actual no permite mover a alcancías).";

export class GestorAprobacionBelo {
  constructor(private readonly ctx: Contexto) {}

  async aprobarConCodigo(id: string, codigo: string): Promise<OperacionAprobable> {
    const op = this.buscar(id);
    const ap = op.datos.aprobacionBelo;
    if (op.datos.estado !== "esperando_aprobacion" || !ap) throw new Error(`La operación ${id} no está esperando la aprobación de Belo`);
    const e = await this.ctx.deps().mcp.aprobarConCodigoSimulado(ap.transaccionId, codigo); // código incorrecto: lanza
    if (e.estado === "pending" || e.estado === "success") {
      this.paso(id, { agente: "persona", accion: `Andrea aprueba en Belo con el código del correo (${ap.transaccionId})`, resultado: "ok" });
    }
    return this.aplicar(op, e);
  }

  async consultar(id: string): Promise<OperacionAprobable> {
    const op = this.buscar(id);
    const ap = op.datos.aprobacionBelo;
    if (!ap || (op.datos.estado !== "esperando_aprobacion" && op.datos.estado !== "procesando")) return this.salida(op);
    return this.aplicar(op, await this.ctx.deps().mcp.consultar(ap.transaccionId));
  }

  private aplicar(op: Operacion, e: EstadoBelo): OperacionAprobable {
    const id = op.datos.id;
    let d = op.datos as PropuestaReparto & RevisionEscudo;
    const aProcesando = () => { if (d.estado === "esperando_aprobacion") d = { ...transicionar(d, "procesando"), explicacion: t.explicarProcesando() }; };

    if (e.estado === "pending") aProcesando();
    if (e.estado === "success") {
      aProcesando();
      d = transicionar(d, "confirmada");
      if (op.tipo === "propuesta") {
        const evidencia = e.movimientoId ? [...d.evidencia, e.movimientoId] : d.evidencia;
        d = { ...d, evidencia, explicacion: t.explicarConfirmada({ ...d, evidencia }) };
        this.paso(id, { agente: "explorer", accion: `Belo confirma la conversión (${e.transaccionId}). ${ALCANCIAS}`, resultado: "ok" });
      } else {
        d = { ...d, explicacion: t.explicarEnvioConfirmado(d.pedido.monto, d.pedido.destino) };
        this.paso(id, { agente: "explorer", accion: `Belo confirma el envío (${e.transaccionId})`, resultado: "ok" });
      }
    }
    if (e.estado === "failed" && e.motivo === "approval_expired" && d.estado === "esperando_aprobacion") {
      d = { ...transicionar(d, "cancelada"), explicacion: t.explicarLinkVencido() };
      this.paso(id, { agente: "explorer", accion: `Venció el link de aprobación de Belo (${e.transaccionId}): no se movió nada`, resultado: "ok" });
    } else if (e.estado === "failed") {
      const motivo = mensajeParaPersona(e.motivo); // nunca el code crudo de Belo
      d = { ...transicionar(d, "fallida"), explicacion: t.explicarFallida(motivo) };
      const estado = this.ctx.estado();
      estado.colaFallos = [...estado.colaFallos.filter((f) => f.llave !== d.llaveIdempotencia),
        { operacionId: id, llave: d.llaveIdempotencia, estado: "fallida", motivo }];
      this.paso(id, { agente: "explorer", accion: `Belo informa que la operación falló (${e.transaccionId}): ${motivo}`, resultado: "riesgo" });
    }

    const estado = this.ctx.estado();
    if (op.tipo === "propuesta") estado.propuestas[id] = d;
    else estado.revisiones[id] = { ...d, puedeCongelarTarjeta: false };
    this.ctx.guardar();
    return this.salida(this.buscar(id));
  }

  private buscar(id: string): Operacion {
    const e = this.ctx.estado();
    if (e.propuestas[id]) return { tipo: "propuesta", datos: e.propuestas[id] };
    if (e.revisiones[id]) return { tipo: "envio", datos: e.revisiones[id] };
    throw new Error(`No existe la operación ${id}`);
  }

  private salida(op: Operacion): OperacionAprobable {
    return op.tipo === "propuesta"
      ? { tipo: "propuesta", propuesta: structuredClone(op.datos) }
      : { tipo: "envio", revision: structuredClone(op.datos) };
  }

  private paso(id: string, paso: PasoTraza): void {
    const e = this.ctx.estado();
    e.trazas[id] = [...(e.trazas[id] ?? []), paso];
  }
}
