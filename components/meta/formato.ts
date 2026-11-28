import type { Centavos } from "@/lib/contrato";
import { formatearUsd } from "@/lib/dinero/formato";

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** "2027-06-30" (o un ISO con hora) → "30 jun 2027". Sin Date: la zona horaria no puede mover el día. */
export function formatearFecha(iso: string): string {
  const [anio, mes, dia] = iso.slice(0, 10).split("-");
  return `${Number(dia)} ${MESES[Number(mes) - 1]} ${anio}`;
}

export function formatearBrl(centesimos: number): string {
  return formatearUsd(centesimos).replace(/^USD /, "BRL ");
}

/** 12.5 → "12,5": el número ya viene de la lógica, solo cambia el separador. */
export function formatearDecimal(valor: number): string {
  return String(valor).replace(".", ",");
}

/**
 * Lo que la persona escribe → centavos, o null si no se entiende.
 * Acepta "800", "800,50", "1.000" y "1.000,50". Sin float: entero y decimales se leen por separado.
 */
export function leerMontoUsd(texto: string): Centavos | null {
  const limpio = texto.trim().replace(/^usd\s*/i, "").replace(/\s/g, "");
  const sinMiles = limpio.replace(/[.,](?=\d{3}(?:[.,]|$))/g, "");
  const partes = /^(\d{1,9})(?:[.,](\d{1,2}))?$/.exec(sinMiles);
  if (!partes) return null;

  const centavos = Number(partes[1]) * 100 + Number((partes[2] ?? "").padEnd(2, "0"));
  return centavos > 0 ? centavos : null;
}

/** Ancho de la barra de progreso, de 0 a 100. Solo es visual: ningún texto muestra este número. */
export function anchoDeAvance(apartado: Centavos, monto: Centavos): number {
  if (monto <= 0) return 0;
  return Math.min(100, Math.floor((apartado * 100) / monto));
}
