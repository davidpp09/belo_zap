// Revisiones del escudo en dos tiempos: la alerta sale al instante y la IA completa el texto en segundo plano.
import type { RevisionEscudo } from "@/lib/contrato";
import { completarRevisionConIa, revisarEnvioRapido } from "@/lib/granja/envio";
import type { DepsGranja } from "@/lib/granja/orquestador";
import type { EstadoApp } from "@/lib/persistencia/estado";

const LARGO_MAXIMO_PEDIDO = 500;

interface Contexto {
  estado: () => EstadoApp;
  deps: () => DepsGranja;
  guardar: () => void;
}

export class GestorRevisiones {
  private readonly enCurso = new Map<string, Promise<RevisionEscudo>>();

  constructor(private readonly ctx: Contexto) {}

  /** Decide con las reglas y responde ya; si hay IA, la arranca en segundo plano. */
  async revisar(texto: string): Promise<RevisionEscudo> {
    if (typeof texto !== "string" || texto.trim() === "") throw new Error("El pedido está vacío");
    const deps = this.ctx.deps();
    const { revision, traza } = await revisarEnvioRapido(texto.slice(0, LARGO_MAXIMO_PEDIDO), deps);
    const estado = this.ctx.estado();
    estado.revisiones[revision.id] = revision;
    estado.trazas[revision.id] = traza;
    if (!deps.ia) estado.revisionesCompletadas.push(revision.id);
    this.ctx.guardar();
    if (deps.ia) void this.completar(revision.id).catch(() => {}); // nunca deja promesas sin manejar
    return structuredClone(revision);
  }

  /** Revisión con el texto final de la IA (o la plantilla). Una sola ejecución por revisión. */
  completar(id: string): Promise<RevisionEscudo> {
    const estado = this.ctx.estado();
    if (!estado.revisiones[id]) return Promise.reject(new Error(`No existe la revisión ${id}`));
    if (estado.revisionesCompletadas.includes(id)) return Promise.resolve(structuredClone(estado.revisiones[id]));
    const previa = this.enCurso.get(id);
    if (previa) return previa.then((r) => structuredClone(r));

    const promesa = (async () => {
      const antes = this.ctx.estado().revisiones[id];
      const r = await completarRevisionConIa({ revision: antes, traza: this.ctx.estado().trazas[id] ?? [] }, this.ctx.deps());
      const despues = this.ctx.estado();
      // Si la persona actuó mientras la IA respondía (p. ej., rechazó), se respeta su acción.
      if (despues.revisiones[id].estado === antes.estado) {
        despues.revisiones[id] = r.revision;
        despues.trazas[id] = r.traza;
      }
      despues.revisionesCompletadas.push(id);
      this.ctx.guardar();
      return despues.revisiones[id];
    })();
    this.enCurso.set(id, promesa);
    void promesa.finally(() => this.enCurso.delete(id)).catch(() => {});
    return promesa.then((r) => structuredClone(r));
  }
}
