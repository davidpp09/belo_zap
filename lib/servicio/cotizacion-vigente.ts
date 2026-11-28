// Al aprobar, la cotización de Belo puede haber vencido (~30 s). Como Belo, "la cotización se actualiza sola":
// se pide una nueva para la misma operación (misma llave). Si los COLt cambian más de 2 %, se vuelve a preguntar.
import type { PasoTraza, PropuestaReparto } from "@/lib/contrato";
import { formatearColt } from "@/lib/dinero/formato";
import * as t from "@/lib/explicacion/plantillas";
import type { CotizacionConversion, McpBelo } from "@/lib/mcp/tipos";
import type { EstadoApp } from "@/lib/persistencia/estado";

const MARGEN_MS = 5_000;          // si quedan menos de 5 s, se renueva: confirmar con reintentos puede tardar
const TOPE_CAMBIO_BPS = 200;      // 2 %

export interface ResultadoCotizacion {
  cotizacion?: CotizacionConversion; // la que se va a confirmar (sin cotización: la ejecución pide una)
  propuesta: PropuestaReparto;       // con los montos al día
  paso?: PasoTraza;
  reconfirmar: boolean;              // true: no seguir; la persona tiene que aprobar de nuevo
}

/** Cambio en puntos básicos, en enteros: |nuevo − mostrado| / mostrado. */
export const cambioBps = (mostrado: number, nuevo: number) =>
  mostrado === 0 ? (nuevo === 0 ? 0 : Infinity) : Math.floor((Math.abs(nuevo - mostrado) * 10_000) / mostrado);

export async function asegurarCotizacion(
  mcp: McpBelo, p: PropuestaReparto, guardada: CotizacionConversion | undefined, ahora: number,
): Promise<ResultadoCotizacion> {
  if (p.reparto.convertir === 0) return { propuesta: p, reconfirmar: false };
  if (guardada && ahora < Date.parse(guardada.venceEn) - MARGEN_MS) return { cotizacion: guardada, propuesta: p, reconfirmar: false };

  let nueva: CotizacionConversion;
  try {
    nueva = await mcp.pedirConversion(p.reparto.convertir); // la misma operación: no hay llave nueva
  } catch {
    return { propuesta: p, reconfirmar: false }; // la ejecución lo vuelve a intentar y, si falla, queda fallida
  }
  const actualizada = { ...p, convertirEnColt: nueva.recibeColt, tasaUsdColt: nueva.tasa };
  const bps = cambioBps(p.convertirEnColt, nueva.recibeColt);
  const pct = `${(bps / 100).toFixed(2).replace(".", ",")} %`;
  const base = `La cotización de Belo venció (más de 30 s); se pidió una nueva: ${formatearColt(nueva.recibeColt)} (antes ${formatearColt(p.convertirEnColt)}, cambio de ${pct})`;

  // Comparación exacta en enteros: |nuevo − mostrado| × 10.000 > 200 × mostrado
  if (Math.abs(nueva.recibeColt - p.convertirEnColt) * 10_000 > TOPE_CAMBIO_BPS * p.convertirEnColt) {
    return {
      cotizacion: nueva,
      propuesta: { ...actualizada, explicacion: `${t.explicarCotizacionCambio(p.convertirEnColt, nueva.recibeColt)} ${t.explicarPropuesta(actualizada)}` },
      paso: { agente: "juez", accion: `${base}. Supera el 2 %: se pide aprobar de nuevo con los montos nuevos.`, resultado: "riesgo" },
      reconfirmar: true,
    };
  }
  return {
    cotizacion: nueva,
    propuesta: actualizada,
    paso: { agente: "explorer", accion: `${base}. Dentro del 2 %: sigue al link de aprobación.`, resultado: "ok" },
    reconfirmar: false,
  };
}

/**
 * Paso previo a aprobar: deja la propuesta con una cotización vigente y los montos al día.
 * Devuelve si hay que volver a preguntar (cambio de más de 2 %) y qué cotización confirmar.
 */
export async function renovarCotizacionSiVencio(
  ctx: { estado: () => EstadoApp; mcp: McpBelo; guardar: () => void; ahora: number }, id: string,
): Promise<{ reconfirmar: boolean; cotizacionId?: string }> {
  const estado = ctx.estado();
  const r = await asegurarCotizacion(ctx.mcp, estado.propuestas[id], estado.cotizaciones[id], ctx.ahora);
  const despues = ctx.estado();
  despues.propuestas[id] = r.propuesta;
  if (r.cotizacion) despues.cotizaciones[id] = r.cotizacion;
  if (r.paso) despues.trazas[id] = [...(despues.trazas[id] ?? []), r.paso];
  ctx.guardar();
  return { reconfirmar: r.reconfirmar, cotizacionId: r.cotizacion?.transaccionId };
}
