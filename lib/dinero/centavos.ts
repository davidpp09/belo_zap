import type { Centavos } from "@/lib/contrato";

/** Lanza si el valor no es un entero seguro y no negativo (centavos o pesos). */
export function asegurarEntero(valor: number, nombre: string): Centavos {
  if (!Number.isSafeInteger(valor) || valor < 0) {
    throw new RangeError(`${nombre} debe ser un entero no negativo (recibido: ${valor})`);
  }
  return valor;
}

/** División entera exacta: floor(a / b) para a ≥ 0 y b > 0, sin pasar por float. */
export function dividirPiso(a: number, b: number): number {
  return (a - (a % b)) / b;
}

/** División entera con redondeo de la mitad hacia arriba, sin pasar por float. */
export function dividirRedondeo(a: number, b: number): number {
  return dividirPiso(a + dividirPiso(b, 2), b);
}

/** Multiplica dos enteros y lanza si el producto deja de ser exacto. */
export function multiplicarSeguro(a: number, b: number): number {
  const producto = a * b;
  if (!Number.isSafeInteger(producto)) {
    throw new RangeError("El monto es demasiado grande para calcularse con exactitud");
  }
  return producto;
}
