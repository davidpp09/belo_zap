// Adaptador: traduce las herramientas del MCP de Belo (texto, tipos de Belo) al dominio de Belo Zap.
// Para pasar al MCP real basta con darle un cliente real que implemente ClienteBelo.
import type { Centavos, MonedaLocal, Movimiento } from "@/lib/contrato";
import { centesimosATexto, precioATasa, textoACentesimos, textoAColt } from "./belo/decimales";
import type { ClienteBelo, ContactoApi, ExtrasSimulados, TransaccionBelo } from "./belo/tipos";
import { ErrorNegocioBelo, traducirErrorBelo } from "./errores";
import { esMonedaLocal, monedaDe, montoEnUnidad } from "./monedas";
import type { ContactoBelo, CotizacionConversion, CotizacionEnvio, EstadoBelo, McpBelo, RespuestaSaldos } from "./tipos";

type Cliente = ClienteBelo & Partial<ExtrasSimulados>;

/** Tope de páginas de belo_list_transactions (50 por página): si la paginación real no trae totalPages, igual termina. */
export const MAX_PAGINAS_MOVIMIENTOS = 5;

/** Envuelve las herramientas (belo_*, simulado_*) para traducir sus errores: el texto crudo del MCP no sale de aquí. */
function conErroresTraducidos(cliente: Cliente): Cliente {
  return new Proxy(cliente, {
    get(objetivo, prop, receptor) {
      const valor = Reflect.get(objetivo, prop, receptor);
      if (typeof valor !== "function" || typeof prop !== "string" || !/^(belo|simulado)_/.test(prop)) return valor;
      return async (...args: unknown[]) => {
        try {
          return await valor.apply(objetivo, args);
        } catch (e) {
          throw traducirErrorBelo(e);
        }
      };
    },
  });
}

function destinoDe(c: ContactoApi): string {
  const tag = c.addresses.find((a) => a.addressType === "BELOTAG");
  return tag ? `${c.name} (belotag $${tag.address})` : c.name;
}

/** Con la moneda real de Belo (MEXt incluido). Si la demo no la sabe mostrar (BTC…), el movimiento no se lista. */
function aMovimiento(tx: TransaccionBelo, contactos: ContactoApi[]): Movimiento | null {
  const moneda = monedaDe(tx.currency);
  if (!moneda) return null;
  const base = { id: tx.id, fecha: tx.createdAt, monto: montoEnUnidad(moneda, tx.amount), moneda };
  switch (tx.type) {
    case "deposit":
      return { ...base, tipo: "cobro", contraparte: tx.metadata.counterparty ?? "Depósito", canal: (tx.metadata.rail || undefined) as Movimiento["canal"] };
    case "swap":
      return { ...base, tipo: "conversion", contraparte: "Conversión a COLt" };
    case "transfer": {
      const c = contactos.find((x) => x.addresses.some((a) => a.address === tx.metadata.address));
      const canal = tx.metadata.addressType === "BELOTAG" ? "belotag" : "transferencia";
      return { ...base, tipo: "envio", contraparte: c ? destinoDe(c) : `Cuenta ${tx.metadata.address}`, canal };
    }
    default:
      return { ...base, tipo: "pago_tarjeta", contraparte: tx.metadata.merchant ?? "Retiro", canal: "tarjeta" };
  }
}

export class AdaptadorBelo implements McpBelo {
  private readonly api: Cliente;
  private ultimaTasa?: number; // el preview valida saldo: sin saldo, no hay cotización nueva

  constructor(protected readonly cliente: Cliente) {
    this.api = conErroresTraducidos(cliente);
  }

  async movimientos(): Promise<Movimiento[]> {
    const { contacts } = await this.api.belo_list_contacts({});
    const txs: TransaccionBelo[] = [];
    for (let page = 1; page <= MAX_PAGINAS_MOVIMIENTOS; page++) {
      const r = await this.api.belo_list_transactions({ page, limit: 50 });
      const lote = Array.isArray(r?.transactions) ? r.transactions : [];
      txs.push(...lote);
      const total = r?.pagination?.totalPages;
      if (lote.length === 0 || (typeof total === "number" && page >= total)) break;
    }
    return txs.filter((t) => t.status === "success").map((t) => aMovimiento(t, contacts))
      .filter((m): m is Movimiento => m !== null)
      .sort((a, b) => (a.fecha === b.fecha ? a.id.localeCompare(b.id) : a.fecha.localeCompare(b.fecha)))
      .map((m) => (m.canal === undefined ? (({ canal: _c, ...resto }) => resto)(m) : m));
  }

  async saldos(): Promise<RespuestaSaldos> {
    const r = await this.api.belo_get_balances(); // yield y earned se ignoran a propósito (CNV)
    const monto = (moneda: string) => r.balances.find((b) => b.currency === moneda)?.amount ?? "0";
    // Las monedas locales (MEXt…) van con su moneda real y solo si tienen saldo.
    const locales = r.balances
      .filter((b) => esMonedaLocal(b.currency) && textoACentesimos(b.amount) > 0)
      .map((b) => ({ moneda: b.currency as MonedaLocal, disponible: textoACentesimos(b.amount) }));
    return {
      saldos: [
        { moneda: "USDC", disponible: textoACentesimos(monto("USDC")) },
        { moneda: "COLt", disponible: textoAColt(monto("COLt")) },
        ...locales,
      ],
      actualizado: r.updatedAt,
    };
  }

  async contactos(): Promise<ContactoBelo[]> {
    const { contacts } = await this.api.belo_list_contacts({});
    return contacts.map((c) => ({
      id: c.id, nombre: c.name, destino: destinoDe(c),
      direccion: { tipo: c.addresses[0].addressType, valor: c.addresses[0].address },
    }));
  }

  /** Precio de belo_preview_swap por 1 USDC. Si ya no alcanza el saldo para cotizar, usa la última tasa conocida. */
  async tasaUsdColt(): Promise<number> {
    try {
      const q = await this.api.belo_preview_swap({ pairCode: "USDC/COLt", type: "SELL", quoteCurrency: "USDC", quoteAmount: "1.00" });
      return (this.ultimaTasa = precioATasa(q.price));
    } catch (e) {
      if (e instanceof ErrorNegocioBelo && e.codigo === "insufficient_funds" && this.ultimaTasa !== undefined) return this.ultimaTasa;
      throw e;
    }
  }

  async pedirConversion(montoUsd: Centavos): Promise<CotizacionConversion> {
    const q = await this.api.belo_preview_swap({ pairCode: "USDC/COLt", type: "SELL", quoteCurrency: "USDC", quoteAmount: centesimosATexto(montoUsd) });
    this.ultimaTasa = precioATasa(q.price);
    return { transaccionId: q.id, venceEn: q.expiresAt, tasa: this.ultimaTasa, recibeColt: textoAColt(q.baseAmount) };
  }

  async pedirEnvio(direccion: ContactoBelo["direccion"], monto: Centavos): Promise<CotizacionEnvio> {
    const q = await this.api.belo_preview_transfer({ address: direccion.valor, addressType: direccion.tipo, currency: "USDC", quoteAmount: centesimosATexto(monto) });
    const debito = q.debits.find((d) => d.currency === "USDC")?.amount ?? q.amount;
    return { transaccionId: q.id, venceEn: q.expiresAt, recibe: textoACentesimos(q.amount), debita: textoACentesimos(debito), comision: textoACentesimos(q.fee) };
  }

  async confirmar(tipo: "swap" | "transfer", transaccionId: string): Promise<EstadoBelo> {
    const p = { transactionId: transaccionId, waitForApproval: false };
    return this.estadoDe(tipo === "swap" ? await this.api.belo_confirm_swap(p) : await this.api.belo_confirm_transfer(p));
  }

  async consultar(transaccionId: string): Promise<EstadoBelo> {
    return this.estadoDe(await this.api.belo_get_transaction({ transactionId: transaccionId }));
  }

  async aprobarConCodigoSimulado(transaccionId: string, codigo: string): Promise<EstadoBelo> {
    if (!this.cliente.simulado_aprobar_link) throw new Error("En el MCP real la persona aprueba en Belo con el código del correo");
    return this.estadoDe(await this.api.simulado_aprobar_link!({ transactionId: transaccionId, code: codigo }));
  }

  async congelarTarjetaSimulado() {
    if (!this.cliente.simulado_congelar_tarjeta) throw new Error("El MCP real no tiene herramienta para congelar la tarjeta");
    return this.api.simulado_congelar_tarjeta!();
  }

  private async estadoDe(tx: TransaccionBelo): Promise<EstadoBelo> {
    const e: EstadoBelo = { transaccionId: tx.id, estado: tx.status };
    if (tx.status === "awaiting_approval" && tx.approval) {
      const codigoDemo = this.cliente.simulado_leer_codigo ? await this.api.simulado_leer_codigo!({ transactionId: tx.id }) : undefined;
      e.aprobacion = { transaccionId: tx.id, link: tx.approval.url, venceEn: tx.approval.expiresAt, ...(codigoDemo ? { codigoDemo } : {}) };
    }
    if (tx.status === "success") e.movimientoId = tx.id;
    if (tx.failureReason) e.motivo = tx.failureReason;
    return e;
  }
}
