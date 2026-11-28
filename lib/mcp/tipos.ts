// Firmas del MCP V1 de Belo. La lógica solo depende de esta interfaz:
// cambiar al MCP real es escribir otra implementación, sin tocar la granja.
import type { Centavos, Movimiento, Saldo } from "@/lib/contrato";

/** Respuesta de account.balances: USDC en centavos, COP en pesos enteros. */
export interface RespuestaSaldos {
  saldos: Saldo[];
  actualizado: string; // ISO 8601
}

export interface ResultadoRamp {
  llaveIdempotencia: string;
  movimientoId: string;
  montoUsd: Centavos;
  recibidoColt: number;
  tasa: number;
}

export interface ResultadoEnvio {
  llaveIdempotencia: string;
  movimientoId: string;
  monto: Centavos;
  destino: string;
}

export type EstadoTarjeta = "activa" | "congelada";

export interface McpBelo {
  /** account.activity */
  accountActivity(): Promise<Movimiento[]>;
  /** account.balances */
  accountBalances(): Promise<RespuestaSaldos>;
  /** exchange.fx */
  exchangeFx(par: "USDC/COLt"): Promise<{ par: "USDC/COLt"; tasa: number }>;
  /** ramp.fiat_crypto: USDC → COP. Idempotente por llave. */
  rampFiatCrypto(p: { llaveIdempotencia: string; montoUsd: Centavos }): Promise<ResultadoRamp>;
  /** transaction.approve: registra la aprobación explícita de la persona. */
  transactionApprove(p: { llaveIdempotencia: string; operacionId: string }): Promise<{ aprobada: true }>;
  /** transfer.send (simulado: no está en el MCP V1 público). Envía USDC. Idempotente por llave. */
  transferSend(p: { llaveIdempotencia: string; monto: Centavos; destino: string }): Promise<ResultadoEnvio>;
  /** card.manage */
  cardManage(accion: "estado" | "congelar"): Promise<{ estado: EstadoTarjeta }>;
}

/** Lo que el MCP simulado necesita guardar para sobrevivir a una recarga. */
export interface SnapshotMcp {
  movimientosNuevos: Movimiento[];
  tarjetaCongelada: boolean;
  rampHechas: Record<string, ResultadoRamp>;
  enviosHechos: Record<string, ResultadoEnvio>;
}
