// Fachada para la demo y los tests: el adaptador real sobre la simulación del MCP de Belo.
import type { Centavos, Movimiento } from "@/lib/contrato";
import { AdaptadorBelo } from "./adaptador";
import { BeloSimulado, type Falla } from "./belo/simulado";
import type { SnapshotBelo } from "./belo/snapshot";

export type { Falla } from "./belo/simulado";

export class McpSimulado extends AdaptadorBelo {
  constructor(snapshot?: Partial<SnapshotBelo>, op?: ConstructorParameters<typeof BeloSimulado>[1]) {
    super(new BeloSimulado(snapshot, op));
  }

  /** La simulación del MCP (herramientas belo_* y simulado_*). */
  get belo(): BeloSimulado { return this.cliente as BeloSimulado; }
  /** Herramientas llamadas, con sus nombres reales: belo_confirm_swap, belo_confirm_transfer… */
  get llamadas(): string[] { return this.belo.llamadas; }
  exportar(): SnapshotBelo { return this.belo.exportar(); }
  /** Las próximas confirmaciones (belo_confirm_*) fallan por "red". */
  inyectarFallas(fallas: Falla[]): void { this.belo.inyectarFallas(fallas); }
  /** SIMULADO: cambia el precio USDC/COLt de las próximas cotizaciones. */
  cambiarPrecioSimulado(precio: number): void { this.belo.cambiarPrecioSimulado(precio); }

  /** Evento de la demo: entra un cobro. Devuelve el movimiento ya en el dominio. */
  simularCobroEntrante(monto: Centavos, contraparte: string, canal: Movimiento["canal"]): Movimiento {
    const tx = this.belo.simularCobroEntrante(monto, contraparte, canal);
    const m: Movimiento = { id: tx.id, fecha: tx.createdAt, tipo: "cobro", monto, moneda: "USDC", contraparte };
    return canal ? { ...m, canal } : m;
  }
}
