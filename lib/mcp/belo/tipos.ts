// Formas de las herramientas del MCP real de Belo (docs/mcp-real.md). Montos como texto con decimales.
// Los nombres de algunos campos de respuesta (montos del swap) no están documentados: se validan en el adaptador.

export type TipoTransaccion = "deposit" | "withdrawal" | "swap" | "transfer" | "pix_payout";
export type EstadoTransaccion = "awaiting_approval" | "pending" | "success" | "failed";
export const TIPOS_DIRECCION = ["on-chain", "CVU", "CBU", "ALIAS", "QR", "BELOTAG", "EMAIL", "USER", "DEPAY_QR"] as const;
export type TipoDireccion = (typeof TIPOS_DIRECCION)[number];

export interface TransaccionBelo {
  id: string;
  type: TipoTransaccion;
  status: EstadoTransaccion;
  currency: string;
  amount: string;                    // "300.00"
  createdAt: string;                 // ISO 8601
  metadata: Record<string, string>;  // counterparty, rail, address, addressType, pairCode, baseAmount, merchant…
  approval?: { url: string; expiresAt: string };
  failureReason?: string;            // p. ej. "approval_expired", "insufficient_funds"
}

export interface ContactoApi {
  id: string;
  name: string;
  favorite: boolean;
  addresses: { addressType: TipoDireccion; address: string; currency: string }[];
}

export interface RespuestaBalances {
  balances: { currency: string; amount: string }[];
  yield: { rate: string };                                   // existe en el real; Belo Zap NO lo usa (CNV)
  earned: { total: string; today: string; month: string };   // ídem
  updatedAt: string;
}

export interface CotizacionSwap {
  id: string;
  pairCode: string;
  type: "BUY" | "SELL";
  price: string;
  quoteCurrency: string;
  quoteAmount: string;
  baseCurrency: string;
  baseAmount: string;
  expiresAt: string;
}

export interface CotizacionTransfer {
  id: string;
  amount: string;        // lo que recibe el destino
  fee: string;
  exchangeRate: string;
  expiresAt: string;
  debits: { currency: string; amount: string }[];
}

/** Herramientas del MCP real que usa Belo Zap. Un cliente del MCP real implementaría esto mismo. */
export interface ClienteBelo {
  belo_get_balances(): Promise<RespuestaBalances>;
  belo_list_transactions(p: { currency?: string; type?: TipoTransaccion; page?: number; limit?: number }):
    Promise<{ transactions: TransaccionBelo[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>;
  belo_list_contacts(p: { search?: string; addressType?: TipoDireccion }): Promise<{ contacts: ContactoApi[] }>;
  belo_get_transaction(p: { transactionId: string }): Promise<TransaccionBelo>;
  belo_preview_swap(p: { pairCode: string; type: "BUY" | "SELL"; quoteCurrency: string; quoteAmount: string }): Promise<CotizacionSwap>;
  belo_confirm_swap(p: { transactionId: string; waitForApproval?: boolean }): Promise<TransaccionBelo>;
  belo_preview_transfer(p: { address: string; addressType: TipoDireccion; currency: string; quoteAmount: string; quoteCurrency?: string }):
    Promise<CotizacionTransfer>;
  belo_confirm_transfer(p: { transactionId: string; waitForApproval?: boolean }): Promise<TransaccionBelo>;
}

/** Extras que NO existen en el MCP real. Solo la simulación los tiene. */
export interface ExtrasSimulados {
  simulado_aprobar_link(p: { transactionId: string; code: string }): Promise<TransaccionBelo>;
  simulado_leer_codigo(p: { transactionId: string }): Promise<string>;
  simulado_congelar_tarjeta(): Promise<{ estado: "activa" | "congelada" }>;
  simulado_estado_tarjeta(): Promise<{ estado: "activa" | "congelada" }>;
}
