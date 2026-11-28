// Fechas por día calendario (UTC), sin horas: los plazos de una meta se cuentan en días.
const DIA_MS = 86_400_000;

/** "2026-11-28T14:59:26Z" o "2026-11-28" → "2026-11-28". */
export const dia = (fecha: string): string => fecha.slice(0, 10);

const aMs = (d: string): number => {
  const ms = Date.parse(`${dia(d)}T00:00:00Z`);
  if (Number.isNaN(ms)) throw new RangeError(`Fecha inválida: "${d}"`);
  return ms;
};

/** Días de `desde` a `hasta` (puede ser negativo). */
export const diasEntre = (desde: string, hasta: string): number => Math.round((aMs(hasta) - aMs(desde)) / DIA_MS);

/** El día `n` días antes de `d`. */
export const restarDias = (d: string, n: number): string => new Date(aMs(d) - n * DIA_MS).toISOString().slice(0, 10);
