// Máquina de estados: única fuente de verdad del estado de una operación.
import type { EstadoOperacion } from "@/lib/contrato";

const TRANSICIONES: Record<EstadoOperacion, readonly EstadoOperacion[]> = {
  creada: ["pendiente", "bloqueada", "cancelada"],
  pendiente: ["confirmada", "fallida", "cancelada", "desconocida", "bloqueada"], // el escudo puede frenar antes de aprobar
  desconocida: ["confirmada", "fallida"], // se revalida; un corte de red no es un fallo
  confirmada: [],
  fallida: [],
  cancelada: [],
  bloqueada: [],
};

export class ErrorTransicion extends Error {
  constructor(de: EstadoOperacion, a: EstadoOperacion) {
    super(`Transición inválida: ${de} → ${a}`);
    this.name = "ErrorTransicion";
  }
}

export function puedeTransicionar(de: EstadoOperacion, a: EstadoOperacion): boolean {
  return TRANSICIONES[de].includes(a);
}

export function esFinal(estado: EstadoOperacion): boolean {
  return TRANSICIONES[estado].length === 0;
}

/** Devuelve una copia con el estado nuevo, o lanza si el salto no está permitido. */
export function transicionar<T extends { estado: EstadoOperacion }>(op: T, a: EstadoOperacion): T {
  if (!puedeTransicionar(op.estado, a)) throw new ErrorTransicion(op.estado, a);
  return { ...op, estado: a };
}
