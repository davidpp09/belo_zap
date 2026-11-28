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

function limpiarSaldos(r: RespuestaBalances): RespuestaBalances {
  return {
    balances: r.balances.map(({ currency, amount }) => ({ currency, amount })),
    yield: { rate: "0" },
    earned: { total: "0", today: "0", month: "0" },
    updatedAt: r.updatedAt,
  };
}

interface ListaTransacciones {
  transactions: TransaccionBelo[];
  pagination: unknown;
}

export function limpiarRespuesta(herramienta: HerramientaPermitida, respuesta: unknown): unknown {
  if (herramienta === "belo_get_balances") return limpiarSaldos(respuesta as RespuestaBalances);
  if (herramienta === "belo_list_transactions") {
    const lista = respuesta as ListaTransacciones;
    return { transactions: lista.transactions.map(limpiarTransaccion), pagination: lista.pagination };
  }
  return respuesta;
}
