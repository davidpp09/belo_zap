// Texto de la IA para las propuestas, en segundo plano: la propuesta ya se mostró con la plantilla.
// Solo cambia el texto, solo si sigue pendiente, y una sola llamada por propuesta.
import type { PropuestaReparto } from "@/lib/contrato";
import { completarPropuestaConIa, type DepsGranja } from "@/lib/granja/orquestador";
import type { EstadoApp } from "@/lib/persistencia/estado";

interface Contexto {
  estado: () => EstadoApp;
  deps: () => DepsGranja;
  guardar: () => void;
}

export class GestorPropuestasIa {
  private readonly enCurso = new Map<string, Promise<PropuestaReparto>>();

  constructor(private readonly ctx: Contexto) {}

  /** Llamar justo después de crear la propuesta. Sin IA, queda completa con la plantilla. */
  iniciar(id: string): void {
    if (!this.ctx.deps().ia) {
      this.marcarCompleta(id);
      return;
    }
    void this.completar(id).catch(() => {}); // nunca deja promesas sin manejar
  }

  completar(id: string): Promise<PropuestaReparto> {
    const estado = this.ctx.estado();
    if (!estado.propuestas[id]) return Promise.reject(new Error(`No existe la propuesta ${id}`));
    if (estado.propuestasCompletadas.includes(id)) return Promise.resolve(structuredClone(estado.propuestas[id]));
    const previa = this.enCurso.get(id);
    if (previa) return previa.then((p) => structuredClone(p));

    const promesa = (async () => {
      const antes = this.ctx.estado();
      const r = await completarPropuestaConIa({ propuesta: antes.propuestas[id], traza: antes.trazas[id] ?? [] }, this.ctx.deps());
      const ahora = this.ctx.estado();
      const actual = ahora.propuestas[id];
      if (actual.estado === "pendiente" && r.propuesta.explicacion !== actual.explicacion) {
        ahora.propuestas[id] = { ...actual, explicacion: r.propuesta.explicacion };
      }
      if (actual.estado === "pendiente") {
        const nuevos = r.traza.slice((antes.trazas[id] ?? []).length);
        ahora.trazas[id] = [...(ahora.trazas[id] ?? []), ...nuevos];
      }
      this.marcarCompleta(id);
      return ahora.propuestas[id];
    })();
    this.enCurso.set(id, promesa);
    void promesa.finally(() => this.enCurso.delete(id)).catch(() => {});
    return promesa.then((p) => structuredClone(p));
  }

  private marcarCompleta(id: string): void {
    const estado = this.ctx.estado();
    if (!estado.propuestasCompletadas.includes(id)) estado.propuestasCompletadas.push(id);
    this.ctx.guardar();
  }
}
