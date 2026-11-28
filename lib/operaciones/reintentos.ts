// Reintentos con backoff exponencial y tope. Solo se reintentan cortes de conexión,
// siempre con la misma llave de idempotencia (la decide quien llama).

export const ESPERAS_MS = [1000, 2000, 4000, 8000] as const;

/** Error de red o timeout: no sabemos si la operación se ejecutó. */
export class ErrorConexion extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "ErrorConexion";
  }
}

export type ResultadoEjecucion<T> =
  | { estado: "confirmada"; valor: T; intentos: number }
  | { estado: "desconocida" | "fallida"; error: string; intentos: number };

interface Opciones {
  dormir?: (ms: number) => Promise<void>;
  esperas?: readonly number[];
}

const dormirReal = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function ejecutarConReintentos<T>(
  fn: () => Promise<T>,
  { dormir = dormirReal, esperas = ESPERAS_MS }: Opciones = {},
): Promise<ResultadoEjecucion<T>> {
  for (let intento = 1; ; intento++) {
    try {
      return { estado: "confirmada", valor: await fn(), intentos: intento };
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e);
      if (!(e instanceof ErrorConexion)) return { estado: "fallida", error, intentos: intento };
      const espera = esperas[intento - 1];
      if (espera === undefined) return { estado: "desconocida", error, intentos: intento };
      await dormir(espera);
    }
  }
}
