// Preview SIMULADO de Pix Payout (como belo_preview_pix_payout) para lo apartado de una meta cumplida.
// La tasa es una referencia fija, no una predicción del tipo de cambio. Nunca se confirma nada.
import type { Centavos, PreviewPixMeta } from "@/lib/contrato";
import { dividirRedondeo } from "@/lib/dinero/centavos";

export const BRL_POR_USDC_X100 = 540; // 1 USDC = 5,40 BRL (referencia simulada)
const VIGENCIA_MS = 5 * 60_000;

export function previewPix(metaId: string, clavePix: string, usdc: Centavos, ahora: number): PreviewPixMeta {
  const clave = clavePix.trim();
  if (clave.length === 0 || clave.length > 77) throw new RangeError("La clave Pix debe tener entre 1 y 77 caracteres");
  return {
    metaId,
    clavePix: clave,
    descuenta: usdc,
    recibeBrl: dividirRedondeo(usdc * BRL_POR_USDC_X100, 100),
    comisionBrl: 0,
    precio: "1 USDC = 5,40 BRL · referencia simulada; la comisión real la muestra Belo al pagar",
    venceEn: new Date(ahora + VIGENCIA_MS).toISOString(),
    simulado: true,
  };
}
