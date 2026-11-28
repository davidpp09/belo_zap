// Una llave de idempotencia = una sola ejecución. Aprobar dos veces no ejecuta dos veces.

export interface ResultadoIdempotente<T> {
  valor: T;
  repetido: boolean; // true si la llave ya se había usado
}

export class RegistroIdempotente<T> {
  private readonly hechos: Map<string, T>;
  private readonly enCurso = new Map<string, Promise<T>>();

  constructor(inicial: Record<string, T> = {}) {
    this.hechos = new Map(Object.entries(inicial));
  }

  obtener(llave: string): T | undefined {
    return this.hechos.get(llave);
  }

  async ejecutarUnaVez(llave: string, fn: () => Promise<T>): Promise<ResultadoIdempotente<T>> {
    if (this.hechos.has(llave)) return { valor: this.hechos.get(llave) as T, repetido: true };

    const pendiente = this.enCurso.get(llave);
    if (pendiente) return { valor: await pendiente, repetido: true };

    const promesa = fn();
    this.enCurso.set(llave, promesa);
    try {
      const valor = await promesa;
      this.hechos.set(llave, valor);
      return { valor, repetido: false };
    } finally {
      this.enCurso.delete(llave);
    }
  }

  /** Actualiza el resultado guardado de una llave (p. ej., al revalidar una desconocida). */
  registrar(llave: string, valor: T): void {
    this.hechos.set(llave, valor);
  }

  exportar(): Record<string, T> {
    return Object.fromEntries(this.hechos);
  }
}
