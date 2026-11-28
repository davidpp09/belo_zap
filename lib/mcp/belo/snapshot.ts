// Lo que la simulación del MCP de Belo guarda para sobrevivir a una recarga (localStorage).
import type { TransaccionBelo } from "./tipos";

export interface Cotizacion {
  id: string;                        // uuid, como el real
  tipo: "swap" | "transfer";
  expiresAt: string;                 // ~30 s después de cotizar
  usdc: number;                      // delta en centésimos de USDC al liquidarse (negativo si sale)
  colt: number;                      // delta en centésimos de COLt al liquidarse
  metadata: Record<string, string>;  // swap: pairCode, type, price, baseAmount, quoteAmount · transfer: address, addressType
}

export interface SnapshotBelo {
  transacciones: TransaccionBelo[];        // las nuevas, además de las de data/
  cotizaciones: Record<string, Cotizacion>;
  codigos: Record<string, string>;         // código del "correo" por transacción (solo simulación)
  tarjetaCongelada: boolean;
  contador: number;                        // reservado (los ids ahora son uuid)
  precio?: number;                         // COLt por USDC; se cambia con cambiarPrecioSimulado (demo y tests)
}

export const snapshotBeloVacio = (): SnapshotBelo => ({
  transacciones: [], cotizaciones: {}, codigos: {}, tarjetaCongelada: false, contador: 0,
});
