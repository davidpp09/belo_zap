// Arma la tarjeta de aprobación de Belo con los datos ya calculados: la UI solo los muestra.
import type { AprobacionBelo, PropuestaReparto, RevisionEscudo } from "@/lib/contrato";
import { formatearTasa } from "@/lib/dinero/formato";
import type { CotizacionEnvio, LinkAprobacion } from "@/lib/mcp/tipos";

const ORIGEN_USDC = "Tu saldo en USDC de Belo";

/** "1 USDC = 4.000 COLt" (la tasa de la cotización, con hasta 2 decimales). */
export const textoPrecio = (tasa: number) => `1 USDC = ${formatearTasa(tasa)} COLt`;

/** Conversión USDC → COLt: en Belo la comisión va dentro del precio (no hay campo fee). */
export function detalleConversion(link: LinkAprobacion | undefined, p: PropuestaReparto): AprobacionBelo | undefined {
  if (!link) return undefined;
  return {
    ...link,
    recibe: { monto: p.convertirEnColt, moneda: "COLt" },
    descuenta: { monto: p.reparto.convertir, moneda: "USDC", origen: ORIGEN_USDC },
    precio: textoPrecio(p.tasaUsdColt),
    destino: null,
    comision: null,
    notaComision: "Incluida en el precio",
  };
}

/** Envío por BELOTAG o EMAIL: comisión explícita (fee de belo_preview_transfer). */
export function detalleEnvio(link: LinkAprobacion | undefined, rev: RevisionEscudo, cot?: Partial<CotizacionEnvio>): AprobacionBelo | undefined {
  if (!link) return undefined;
  const comision = cot?.comision ?? 0;
  return {
    ...link,
    recibe: { monto: cot?.recibe ?? rev.pedido.monto - comision, moneda: "USDC" },
    descuenta: { monto: cot?.debita ?? rev.pedido.monto, moneda: "USDC", origen: ORIGEN_USDC },
    precio: null,
    destino: rev.pedido.destino,
    comision: { monto: comision, moneda: "USDC" },
    notaComision: null,
  };
}
