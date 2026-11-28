import type { MontoMoneda } from "@/lib/contrato";
import { formatearMoneda } from "@/lib/dinero/formato";

export function formatearMontoMoneda({ monto, moneda }: MontoMoneda): string {
  return formatearMoneda(monto, moneda);
}

/** 872_000 ms → "14:32". Nunca negativo. */
export function formatearRestante(ms: number): string {
  const segundos = Math.max(0, Math.floor(ms / 1000));
  const minutos = Math.floor(segundos / 60);
  return `${minutos}:${String(segundos % 60).padStart(2, "0")}`;
}
