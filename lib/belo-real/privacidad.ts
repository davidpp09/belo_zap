// Lo que sale de la cuenta real hacia el navegador: solo lo que la demo necesita.
// Sin nombres de contrapartes, sin direcciones completas y sin rendimientos (CNV).
import type { RespuestaBalances, TransaccionBelo } from "@/lib/mcp/belo/tipos";
import type { HerramientaPermitida } from "./herramientas";

const METADATA_PUBLICA = ["rail", "addressType", "merchant", "pairCode"] as const;

function enmascarar(direccion: string): string {
  return direccion.length <= 4 ? "****" : `****${direccion.slice(-4)}`;
}

function limpiarTransaccion(tx: TransaccionBelo): TransaccionBelo {
  const metadata: Record<string, string> = {};
  for (const clave of METADATA_PUBLICA) {
    if (tx.metadata?.[clave]) metadata[clave] = tx.metadata[clave];
  }
  if (tx.metadata?.address) metadata.address = enmascarar(tx.metadata.address);

  return {
    id: tx.id,
    type: tx.type,
    status: tx.status,
    currency: tx.currency,
    amount: tx.amount,
    createdAt: tx.createdAt,
    metadata,
  };
}

// El MCP real responde { data: [{ currencyCode, available }] } y el simulador { balances: [{ currency, amount }] }:
// se aceptan las dos y siempre sale la forma del simulador, que es la que usa el resto de la app.
interface SaldoReal {
  currencyCode?: string;
  available?: string;
}

interface SaldosCrudos {
  balances?: { currency: string; amount: string }[];
  data?: SaldoReal[];
  updatedAt?: string;
}

function limpiarSaldos(r: SaldosCrudos): RespuestaBalances {
  const balances = Array.isArray(r?.balances)
    ? r.balances.map(({ currency, amount }) => ({ currency, amount }))
    : (Array.isArray(r?.data) ? r.data : []).map((s) => ({ currency: String(s.currencyCode), amount: String(s.available ?? "0") }));
  return {
    balances,
    yield: { rate: "0" },
    earned: { total: "0", today: "0", month: "0" },
    updatedAt: r?.updatedAt as string,
  };
}

interface PaginacionReal {
  total?: number;
  limit?: number;
  currentPage?: number;
}

interface ListaCruda {
  transactions?: TransaccionBelo[];
  data?: TransaccionBelo[];
  pagination?: unknown;
}

function traducirPaginacion(p: unknown): unknown {
  const real = p as PaginacionReal | undefined;
  if (!real || typeof real.currentPage !== "number") return p;
  const limite = real.limit ?? 0;
  const total = real.total ?? 0;
  return { page: real.currentPage, limit: limite, total, totalPages: limite > 0 ? Math.ceil(total / limite) : 0 };
}

export function limpiarRespuesta(herramienta: HerramientaPermitida, respuesta: unknown): unknown {
  if (herramienta === "belo_get_balances") return limpiarSaldos(respuesta as SaldosCrudos);
  if (herramienta === "belo_list_transactions") {
    const lista = (respuesta ?? {}) as ListaCruda;
    const txs = Array.isArray(lista.transactions) ? lista.transactions : Array.isArray(lista.data) ? lista.data : [];
    return { transactions: txs.map(limpiarTransaccion), pagination: traducirPaginacion(lista.pagination) };
  }
  return respuesta;
}
