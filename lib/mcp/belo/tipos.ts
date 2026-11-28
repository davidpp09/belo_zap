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

/**
 * Respuesta de belo_preview_swap, con la forma exacta observada (28 nov 2026). No trae fee: la comisión va en el precio.
 * Ej.: {"id":"<uuid>","status":"pending","pairCode":"USDC/MEXt","type":"BUY","price":"19.916675211363169772",
 *       "baseAmount":"1.004183","quoteAmount":"20","expiresAt":"<ISO>"}
 */
export interface CotizacionSwap {
  id: string;            // uuid
  status: "pending";     // estado de la cotización (no de una transacción)
  pairCode: string;      // BASE/LOCAL, p. ej. "USDC/COLt"
  type: "BUY" | "SELL";  // BUY = comprar la base pagando con la moneda local
  price: string;         // moneda local por 1 unidad de la base, con muchos decimales; la cotización vence a los ~65 s
  baseAmount: string;    // la otra punta (BUY: base que recibo = quoteAmount / price)
  quoteAmount: string;   // lo pedido, en quoteCurrency, tal como se envió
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
