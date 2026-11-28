// Lo que la simulación del MCP de Belo guarda para sobrevivir a una recarga (localStorage).
import type { TransaccionBelo } from "./tipos";

export interface Cotizacion {
  id: string;
  tipo: "swap" | "transfer";
  montoUsdc: number;      // centésimos de USDC que salen
  expiresAt: string;
  baseAmount?: string;    // swap: COLt que entran (texto)
  address?: string;       // transfer
  addressType?: string;   // transfer
}

export interface SnapshotBelo {
  transacciones: TransaccionBelo[];        // las nuevas, además de las de data/
  cotizaciones: Record<string, Cotizacion>;
  codigos: Record<string, string>;         // código del "correo" por transacción (solo simulación)
  tarjetaCongelada: boolean;
  contador: number;                        // para ids tx_001, tx_002…
}

export const snapshotBeloVacio = (): SnapshotBelo => ({
  transacciones: [], cotizaciones: {}, codigos: {}, tarjetaCongelada: false, contador: 0,
});
