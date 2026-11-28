// Aprobar o rechazar envíos del escudo. Solo una revisión "pendiente" se aprueba; nunca una "bloqueada".
import type { PasoTraza, RevisionEscudo } from "@/lib/contrato";
import type { DepsGranja } from "@/lib/granja/orquestador";
import * as t from "@/lib/explicacion/plantillas";
import type { RegistroIdempotente } from "@/lib/operaciones/idempotencia";
import { transicionar } from "@/lib/operaciones/estados";
import type { Ejecucion, EstadoApp } from "@/lib/persistencia/estado";
import { aplicarEjecucionEnvio, bloquearSiYaNoCumple, ejecutarEnvio } from "./envios-logica";

interface Contexto {
  estado: () => EstadoApp;
  deps: () => DepsGranja;
  guardar: () => void;
  registro: RegistroIdempotente<Ejecucion>;
  completarRevision: (id: string) => Promise<RevisionEscudo>;
  dormir?: (ms: number) => Promise<void>;
}

export class GestorEnvios {
  constructor(private readonly ctx: Contexto) {}

  async aprobar(id: string, llave: string): Promise<RevisionEscudo> {
    const rev = this.revision(id);
    if (llave !== rev.llaveIdempotencia) throw new Error("La llave no corresponde a esta revisión");
    await this.ctx.completarRevision(id); // la IA puede endurecer la decisión: se aprueba sobre la decisión final
    if (this.ctx.registro.obtener(llave)) return this.copia(id); // ya se ejecutó: idempotente

    const actual = this.revision(id);
    if (actual.estado === "bloqueada") throw new Error("La revisión está bloqueada: no se puede aprobar");
    if (actual.estado !== "pendiente") throw new Error(`La revisión está ${actual.estado}: no se puede aprobar`);

    const bloqueo = bloquearSiYaNoCumple(actual, this.ctx.deps().reglas);
    if (bloqueo) {
      this.escribir(id, bloqueo.revision, bloqueo.paso);
      return this.copia(id);
    }

    await this.ctx.registro.ejecutarUnaVez(llave, async () => {
      const vigente = this.revision(id);
      if (vigente.estado !== "pendiente") throw new Error(`La revisión está ${vigente.estado}: no se puede aprobar`);
      const ej = await ejecutarEnvio(this.ctx.deps().mcp, vigente, this.ctx.dormir);
      const { revision, paso, fallos } = aplicarEjecucionEnvio(vigente, ej, this.ctx.estado().colaFallos);
      this.ctx.estado().colaFallos = fallos;
      this.escribir(id, revision, paso);
      return ej;
    });
    this.ctx.guardar(); // la llave queda en el registro recién al resolver
    return this.copia(id);
  }

  async rechazar(id: string): Promise<RevisionEscudo> {
    const rev = this.revision(id);
    if (rev.estado === "cancelada") return this.copia(id);
    if (rev.estado === "bloqueada") throw new Error("La revisión está bloqueada: ya está frenada, no hay nada que rechazar");
    if (rev.estado !== "pendiente") throw new Error(`La revisión está ${rev.estado}: no se puede rechazar`);
    const cancelada = { ...transicionar(rev, "cancelada"), explicacion: t.explicarEnvioCancelado(), puedeCongelarTarjeta: false };
    this.escribir(id, cancelada, { agente: "persona", accion: "Andrea rechaza el envío", resultado: "ok" });
    return this.copia(id);
  }

  private escribir(id: string, revision: RevisionEscudo, paso: PasoTraza): void {
    const estado = this.ctx.estado();
    estado.revisiones[id] = revision;
    estado.trazas[id] = [...(estado.trazas[id] ?? []), paso];
    this.ctx.guardar();
  }

  private revision(id: string): RevisionEscudo {
    const r = this.ctx.estado().revisiones[id];
    if (!r) throw new Error(`No existe la revisión ${id}`);
    return r;
  }

  private copia(id: string): RevisionEscudo {
    return structuredClone(this.revision(id));
  }
}
