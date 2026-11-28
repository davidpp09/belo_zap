/** Error de IA con un mensaje seguro: nunca incluye keys ni respuestas crudas del proveedor. */
export class ErrorIa extends Error {
  constructor(motivo: string) {
    super(motivo);
    this.name = "ErrorIa";
  }
}

/** Descripción apta para logs: tipo de error y código HTTP si lo hay, nunca el mensaje crudo. */
export function describirError(e: unknown): string {
  if (e instanceof ErrorIa) return `ErrorIa: ${e.message}`;
  const status = typeof e === "object" && e !== null && "status" in e ? ` (HTTP ${String((e as { status: unknown }).status)})` : "";
  const nombre = e instanceof Error ? e.name : typeof e;
  return `${nombre}${status}`;
}
