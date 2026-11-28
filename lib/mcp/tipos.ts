// Puerto de dominio: lo que la granja y el servicio necesitan de Belo, ya en centavos y COLt enteros.
// Lo implementa AdaptadorBelo sobre las herramientas del MCP real (o su simulación).
import type { Centavos, Colt, Movimiento, Saldo } from "@/lib/contrato";
import type { EstadoTransaccion, TipoDireccion } from "./belo/tipos";

/** Saldos de belo_get_balances: USDC en centavos, COLt en unidades enteras. */
export interface RespuestaSaldos {
  saldos: Saldo[];
  actualizado: string; // ISO 8601
}

export interface ContactoBelo {
  id: string;
  nombre: string;
  destino: string; // como lo ve la persona y lo usa el escudo: "Mamá (belotag $marthab)"
  direccion: { tipo: TipoDireccion; valor: string };
}

export interface SolicitudBelo {
  transaccionId: string; // id del preview; se usa para confirmar
  venceEn: string;
}

/** belo_preview_transfer: lo que recibe el destino, lo que se debita y la comisión (en centavos USDC). */
export interface CotizacionEnvio extends SolicitudBelo {
  recibe: Centavos;
  debita: Centavos;
  comision: Centavos;
}

/** Link de aprobación que devuelve belo_confirm_* (el resto de la tarjeta lo arma el servicio). */
export interface LinkAprobacion {
  transaccionId: string;
  link: string;
  venceEn: string;
  codigoDemo?: string; // solo simulación
}

export interface CotizacionConversion extends SolicitudBelo {
  tasa: number;     // COLt por USDC
  recibeColt: Colt;
}

export interface EstadoBelo {
  transaccionId: string;
  estado: EstadoTransaccion;   // awaiting_approval | pending | success | failed
  aprobacion?: LinkAprobacion; // mientras espera el link de aprobación
  movimientoId?: string;       // cuando se liquidó (success)
  motivo?: string;             // cuando falló: approval_expired, insufficient_funds…
}

export type EstadoTarjeta = "activa" | "congelada";

export interface McpBelo {
  movimientos(): Promise<Movimiento[]>;          // belo_list_transactions (solo liquidadas), en orden cronológico
  saldos(): Promise<RespuestaSaldos>;            // belo_get_balances (sin rendimientos: CNV)
  contactos(): Promise<ContactoBelo[]>;          // belo_list_contacts
  tasaUsdColt(): Promise<number>;                // belo_preview_swap (USDC/COLt)
  pedirConversion(montoUsd: Centavos): Promise<CotizacionConversion>;                       // belo_preview_swap
  pedirEnvio(direccion: ContactoBelo["direccion"], monto: Centavos): Promise<CotizacionEnvio>; // belo_preview_transfer
  confirmar(tipo: "swap" | "transfer", transaccionId: string): Promise<EstadoBelo>;         // belo_confirm_*
  consultar(transaccionId: string): Promise<EstadoBelo>;                                    // belo_get_transaction
  /** SIMULADO: en el real la persona abre el link de Belo y escribe el código del correo. */
  aprobarConCodigoSimulado(transaccionId: string, codigo: string): Promise<EstadoBelo>;
  /** SIMULADO: el MCP real no tiene herramienta para congelar la tarjeta. */
  congelarTarjetaSimulado(): Promise<{ estado: EstadoTarjeta }>;
}
