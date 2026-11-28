import type { MontoMoneda } from "@/lib/contrato";
import { formatearColt, formatearUsd } from "@/lib/dinero/formato";

/** USDC y USD llegan en centavos; COLt en unidades enteras. Solo da formato, no calcula. */
export function formatearMontoMoneda({ monto, moneda }: MontoMoneda): string {
  if (moneda === "COLt") return formatearColt(monto);
  const enUsd = formatearUsd(monto);
  return moneda === "USDC" ? enUsd.replace("USD", "USDC") : enUsd;
}

/** 872_000 ms → "14:32". Nunca negativo. */
export function formatearRestante(ms: number): string {
  const segundos = Math.max(0, Math.floor(ms / 1000));
  const minutos = Math.floor(segundos / 60);
  return `${minutos}:${String(segundos % 60).padStart(2, "0")}`;
}
