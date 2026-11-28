// Matemática de belo_preview_swap con la forma observada del MCP real (28 nov 2026):
// pairCode BASE/LOCAL ("USDC/COLt"), price = moneda local por 1 unidad de la base, sin campo fee
// (la comisión va dentro del precio). quoteAmount está en quoteCurrency; baseAmount es la otra punta.
//  - BUY  + quoteCurrency local (observado): pago quoteAmount COLt, recibo baseAmount = quoteAmount / price USDC.
//  - SELL + quoteCurrency USDC (Andrea; NO observado): vendo quoteAmount USDC, recibo baseAmount = quoteAmount × price COLt.
import fx from "@/data/exchange.fx.json";
import { aEscalado, centesimosATexto, escaladoATexto, textoACentesimos } from "./decimales";
import type { TransaccionBelo } from "./tipos";

export const PRECIO_INICIAL = fx.tasa;                                // COLt por USDC (simulado)
/** El real manda el precio con 18 decimales. */
export const precioTexto = (precio: number) => `${precio}.${"0".repeat(18)}`;
export const VIGENCIA_COTIZACION_MS = 65_000;                         // como la real: belo_preview_swap venció a los ~65 s (28 nov 2026)
export const VIGENCIA_LINK_MS = 15 * 60_000;                          // el link de aprobación vence a los 15 min

export interface SwapCalculado {
  usdc: number;          // delta en centésimos de USDC (negativo si sale)
  colt: number;          // delta en centésimos de COLt (negativo si sale)
  debita: "USDC" | "COLt";
  monto: number;         // centésimos que salen de la moneda debitada
  baseAmount: string;    // texto que devuelve el preview
}

export function calcularSwap(p: { pairCode: string; type: string; quoteCurrency: string; quoteAmount: string }, precio: number): SwapCalculado {
  const PRECIO_COLT = BigInt(precio);
  if (p.pairCode !== "USDC/COLt") throw new Error(`Par no soportado en la simulación: ${p.pairCode}`);
  const cantidad = aEscalado(p.quoteAmount, 2); // centésimos de quoteCurrency
  if (cantidad === 0n) throw new Error("El monto debe ser mayor que cero");

  if (p.type === "SELL" && p.quoteCurrency === "USDC") {
    const colt = cantidad * PRECIO_COLT;
    return { usdc: -Number(cantidad), colt: Number(colt), debita: "USDC", monto: Number(cantidad), baseAmount: centesimosATexto(Number(colt)) };
  }
  if (p.type === "BUY" && p.quoteCurrency === "COLt") {
    // micro-USDC = centésimos COLt × 10.000 / precio, redondeado la mitad hacia arriba
    const micro = (cantidad * 20_000n + PRECIO_COLT) / (2n * PRECIO_COLT);
    const usdc = (micro * 2n + 10_000n) / 20_000n;
    return { usdc: Number(usdc), colt: -Number(cantidad), debita: "COLt", monto: Number(cantidad), baseAmount: escaladoATexto(micro, 6) };
  }
  throw new Error(`Combinación no soportada en la simulación: ${p.type} con quoteCurrency ${p.quoteCurrency}`);
}

/** Delta de USDC de una transacción liquidada: los swaps nuevos lo traen; lo demás entra (deposit) o sale. */
export function deltaUsdc(t: TransaccionBelo): number {
  if (t.metadata.usdcDelta !== undefined) return Number(t.metadata.usdcDelta);
  return (t.type === "deposit" ? 1 : -1) * textoACentesimos(t.amount);
}

/** Código de 6 dígitos del "correo" de Belo (solo simulación). */
export const codigoAleatorio = () => String(Math.floor(100000 + Math.random() * 900000));
