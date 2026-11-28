// Adaptador: traduce las herramientas del MCP de Belo (texto, tipos de Belo) al dominio de Belo Zap.
// Para pasar al MCP real basta con darle un cliente real que implemente ClienteBelo.
import type { Centavos, Movimiento } from "@/lib/contrato";
import { centesimosATexto, textoACentesimos, textoAColt } from "./belo/decimales";
import type { ClienteBelo, ContactoApi, ExtrasSimulados, TransaccionBelo } from "./belo/tipos";
import type { ContactoBelo, CotizacionConversion, EstadoBelo, McpBelo, RespuestaSaldos, SolicitudBelo } from "./tipos";

type Cliente = ClienteBelo & Partial<ExtrasSimulados>;

function destinoDe(c: ContactoApi): string {
  const tag = c.addresses.find((a) => a.addressType === "BELOTAG");
  return tag ? `${c.name} (belotag $${tag.address})` : c.name;
}

function aMovimiento(tx: TransaccionBelo, contactos: ContactoApi[]): Movimiento {
  const base = { id: tx.id, fecha: tx.createdAt, monto: textoACentesimos(tx.amount), moneda: "USDC" as const };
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
  constructor(protected readonly cliente: Cliente) {}

  async movimientos(): Promise<Movimiento[]> {
    const { contacts } = await this.cliente.belo_list_contacts({});
    const txs: TransaccionBelo[] = [];
    for (let page = 1; ; page++) {
      const r = await this.cliente.belo_list_transactions({ page, limit: 50 });
      txs.push(...r.transactions);
      if (page >= r.pagination.totalPages) break;
    }
    return txs.filter((t) => t.status === "success").map((t) => aMovimiento(t, contacts))
      .sort((a, b) => (a.fecha === b.fecha ? a.id.localeCompare(b.id) : a.fecha.localeCompare(b.fecha)))
      .map((m) => (m.canal === undefined ? (({ canal: _c, ...resto }) => resto)(m) : m));
  }

  async saldos(): Promise<RespuestaSaldos> {
    const r = await this.cliente.belo_get_balances(); // yield y earned se ignoran a propósito (CNV)
    const monto = (moneda: string) => r.balances.find((b) => b.currency === moneda)?.amount ?? "0";
    return {
      saldos: [{ moneda: "USDC", disponible: textoACentesimos(monto("USDC")) }, { moneda: "COLt", disponible: textoAColt(monto("COLt")) }],
      actualizado: r.updatedAt,
    };
  }

  async contactos(): Promise<ContactoBelo[]> {
    const { contacts } = await this.cliente.belo_list_contacts({});
    return contacts.map((c) => ({
      id: c.id, nombre: c.name, destino: destinoDe(c),
      direccion: { tipo: c.addresses[0].addressType, valor: c.addresses[0].address },
    }));
  }

  async tasaUsdColt(): Promise<number> {
    const q = await this.cliente.belo_preview_swap({ pairCode: "USDC/COLt", type: "SELL", quoteCurrency: "USDC", quoteAmount: "1.00" });
    return textoACentesimos(q.price) / 100;
  }

  async pedirConversion(montoUsd: Centavos): Promise<CotizacionConversion> {
    const q = await this.cliente.belo_preview_swap({ pairCode: "USDC/COLt", type: "SELL", quoteCurrency: "USDC", quoteAmount: centesimosATexto(montoUsd) });
    return { transaccionId: q.id, venceEn: q.expiresAt, tasa: textoACentesimos(q.price) / 100, recibeColt: textoAColt(q.baseAmount) };
  }

  async pedirEnvio(direccion: ContactoBelo["direccion"], monto: Centavos): Promise<SolicitudBelo> {
    const q = await this.cliente.belo_preview_transfer({ address: direccion.valor, addressType: direccion.tipo, currency: "USDC", quoteAmount: centesimosATexto(monto) });
    return { transaccionId: q.id, venceEn: q.expiresAt };
  }

  async confirmar(tipo: "swap" | "transfer", transaccionId: string): Promise<EstadoBelo> {
    const p = { transactionId: transaccionId, waitForApproval: false };
    return this.estadoDe(tipo === "swap" ? await this.cliente.belo_confirm_swap(p) : await this.cliente.belo_confirm_transfer(p));
  }

  async consultar(transaccionId: string): Promise<EstadoBelo> {
    return this.estadoDe(await this.cliente.belo_get_transaction({ transactionId: transaccionId }));
  }

  async aprobarConCodigoSimulado(transaccionId: string, codigo: string): Promise<EstadoBelo> {
    if (!this.cliente.simulado_aprobar_link) throw new Error("En el MCP real la persona aprueba en Belo con el código del correo");
    return this.estadoDe(await this.cliente.simulado_aprobar_link({ transactionId: transaccionId, code: codigo }));
  }

  async congelarTarjetaSimulado() {
    if (!this.cliente.simulado_congelar_tarjeta) throw new Error("El MCP real no tiene herramienta para congelar la tarjeta");
    return this.cliente.simulado_congelar_tarjeta();
  }

  private async estadoDe(tx: TransaccionBelo): Promise<EstadoBelo> {
    const e: EstadoBelo = { transaccionId: tx.id, estado: tx.status };
    if (tx.status === "awaiting_approval" && tx.approval) {
      const codigoDemo = this.cliente.simulado_leer_codigo ? await this.cliente.simulado_leer_codigo({ transactionId: tx.id }) : undefined;
      e.aprobacion = { transaccionId: tx.id, link: tx.approval.url, venceEn: tx.approval.expiresAt, ...(codigoDemo ? { codigoDemo } : {}) };
    }
    if (tx.status === "success") e.movimientoId = tx.id;
    if (tx.failureReason) e.motivo = tx.failureReason;
    return e;
  }
}
