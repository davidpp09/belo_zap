// Simulación del MCP real de Belo: mismas herramientas, formas y flujo de aprobación. Nada de dinero real.
// preview → confirm → awaiting_approval (link + código por correo, vence en 15 min) → pending → success | failed
import saldos from "@/data/account.balances.json";
import escenarios from "@/data/escenarios.json";
import fx from "@/data/exchange.fx.json";
import type { Centavos, Movimiento } from "@/lib/contrato";
import { asegurarEntero } from "@/lib/dinero/centavos";
import { normalizar } from "@/lib/escudo/texto";
import { ErrorConexion } from "@/lib/operaciones/reintentos";
import { CONTACTOS, TRANSACCIONES_BASE } from "./datos";
import { centesimosATexto, textoACentesimos } from "./decimales";
import { sinSaldo } from "./errores";
import { type SnapshotBelo, snapshotBeloVacio, type Cotizacion } from "./snapshot";
import type * as T from "./tipos";
import { TIPOS_DIRECCION } from "./tipos";

export type Falla = "antes" | "despues";

const USDC_BASE = saldos.saldos.find((s) => s.moneda === "USDC")?.disponible ?? 0;
const COLT_BASE = (saldos.saldos.find((s) => s.moneda === "COLt")?.disponible ?? 0) * 100; // en centésimos
const FECHA_DEMO = Date.parse(escenarios.cobroDemo.fecha);
const VIGENCIA_MS = 15 * 60 * 1000;
const PASO_MS = 5 * 60 * 1000;
const PRECIO = fx.tasa;

const codigoAleatorio = () => String(Math.floor(100000 + Math.random() * 900000));

export class BeloSimulado implements T.ClienteBelo, T.ExtrasSimulados {
  readonly llamadas: string[] = [];
  private fallas: Falla[] = [];
  private s: SnapshotBelo;
  private readonly ahora: () => number;
  private readonly generarCodigo: () => string;

  constructor(snapshot?: Partial<SnapshotBelo>, op: { ahora?: () => number; generarCodigo?: () => string } = {}) {
    this.s = { ...snapshotBeloVacio(), ...structuredClone(snapshot ?? {}) };
    this.ahora = op.ahora ?? Date.now;
    this.generarCodigo = op.generarCodigo ?? codigoAleatorio;
  }

  exportar(): SnapshotBelo { return structuredClone(this.s); }
  inyectarFallas(fallas: Falla[]): void { this.fallas.push(...fallas); }

  /** Evento de la demo (no es una herramienta del MCP): entra un cobro por Deel o ACH. */
  simularCobroEntrante(monto: Centavos, contraparte: string, canal: Movimiento["canal"]): T.TransaccionBelo {
    asegurarEntero(monto, "El cobro");
    if (monto === 0) throw new RangeError("El cobro debe ser mayor que cero");
    const n = [...TRANSACCIONES_BASE, ...this.s.transacciones].filter((t) => t.id.startsWith("mov_")).length + 1;
    const tx: T.TransaccionBelo = {
      id: `mov_${String(n).padStart(3, "0")}`, type: "deposit", status: "success", currency: "USDC",
      amount: centesimosATexto(monto), createdAt: this.siguienteFecha(), metadata: { counterparty: contraparte, rail: canal ?? "" },
    };
    this.s.transacciones.push(tx);
    return structuredClone(tx);
  }

  async belo_get_balances(): Promise<T.RespuestaBalances> {
    this.llamadas.push("belo_get_balances");
    const colt = this.exitosas().filter((t) => t.type === "swap" && t.metadata.baseAmount)
      .reduce((s, t) => s + textoACentesimos(t.metadata.baseAmount), COLT_BASE);
    const ultima = this.s.transacciones.filter((t) => t.status === "success").at(-1)?.createdAt;
    return {
      balances: [{ currency: "USDC", amount: centesimosATexto(this.saldoUsdc()) }, { currency: "COLt", amount: centesimosATexto(colt) }],
      yield: { rate: "0.00" }, earned: { total: "0.00", today: "0.00", month: "0.00" },
      updatedAt: ultima && ultima > saldos.actualizado ? ultima : saldos.actualizado,
    };
  }

  async belo_list_transactions(p: Parameters<T.ClienteBelo["belo_list_transactions"]>[0]) {
    this.llamadas.push("belo_list_transactions");
    const limit = Math.min(Math.max(p.limit ?? 20, 1), 50);
    const page = Math.max(p.page ?? 1, 1);
    const todas = [...TRANSACCIONES_BASE, ...this.s.transacciones.filter((t) => t.status === "success" || t.status === "failed")]
      .filter((t) => (!p.type || t.type === p.type) && (!p.currency || t.currency === p.currency))
      .sort((a, b) => (a.createdAt === b.createdAt ? b.id.localeCompare(a.id) : b.createdAt.localeCompare(a.createdAt)));
    return {
      transactions: structuredClone(todas.slice((page - 1) * limit, page * limit)),
      pagination: { page, limit, total: todas.length, totalPages: Math.ceil(todas.length / limit) },
    };
  }

  async belo_list_contacts(p: { search?: string; addressType?: T.TipoDireccion }) {
    this.llamadas.push("belo_list_contacts");
    const q = p.search ? normalizar(p.search) : "";
    const contacts = CONTACTOS.filter((c) => (!q || normalizar(c.name).includes(q)) && (!p.addressType || c.addresses.some((a) => a.addressType === p.addressType)));
    return { contacts: structuredClone(contacts.slice(0, 30)) };
  }

  async belo_get_transaction({ transactionId }: { transactionId: string }): Promise<T.TransaccionBelo> {
    this.llamadas.push("belo_get_transaction");
    const tx = this.s.transacciones.find((t) => t.id === transactionId) ?? TRANSACCIONES_BASE.find((t) => t.id === transactionId);
    if (!tx) throw new Error(`No existe la transacción ${transactionId}`);
    this.actualizar(tx, true);
    return structuredClone(tx);
  }

  async belo_preview_swap(p: { pairCode: string; type: "BUY" | "SELL"; quoteCurrency: string; quoteAmount: string }): Promise<T.CotizacionSwap> {
    this.llamadas.push("belo_preview_swap");
    if (p.pairCode !== "USDC/COLt" || p.type !== "SELL" || p.quoteCurrency !== "USDC") throw new Error(`Par no soportado en la simulación: ${p.pairCode} ${p.type}`);
    const monto = this.validarMonto(p.quoteAmount);
    const cot = this.nuevaCotizacion({ tipo: "swap", montoUsdc: monto, baseAmount: centesimosATexto(monto * PRECIO) });
    return {
      id: cot.id, pairCode: p.pairCode, type: p.type, price: centesimosATexto(PRECIO * 100), quoteCurrency: "USDC",
      quoteAmount: centesimosATexto(monto), baseCurrency: "COLt", baseAmount: cot.baseAmount ?? "0.00", expiresAt: cot.expiresAt,
    };
  }

  async belo_preview_transfer(p: { address: string; addressType: T.TipoDireccion; currency: string; quoteAmount: string }): Promise<T.CotizacionTransfer> {
    this.llamadas.push("belo_preview_transfer");
    if (!TIPOS_DIRECCION.includes(p.addressType)) throw new Error(`addressType inválido: ${p.addressType}`);
    if (p.currency !== "USDC") throw new Error(`Moneda no soportada en la simulación: ${p.currency}`);
    const monto = this.validarMonto(p.quoteAmount);
    const cot = this.nuevaCotizacion({ tipo: "transfer", montoUsdc: monto, address: p.address, addressType: p.addressType });
    const texto = centesimosATexto(monto);
    return { id: cot.id, amount: texto, fee: "0.00", exchangeRate: "1.00", expiresAt: cot.expiresAt, debits: [{ currency: "USDC", amount: texto }] };
  }

  async belo_confirm_swap(p: { transactionId: string; waitForApproval?: boolean }) { return this.confirmar("swap", p.transactionId); }
  async belo_confirm_transfer(p: { transactionId: string; waitForApproval?: boolean }) { return this.confirmar("transfer", p.transactionId); }

  async simulado_aprobar_link({ transactionId, code }: { transactionId: string; code: string }): Promise<T.TransaccionBelo> {
    this.llamadas.push("simulado_aprobar_link");
    const tx = this.s.transacciones.find((t) => t.id === transactionId);
    if (!tx) throw new Error(`No existe la transacción ${transactionId}`);
    this.actualizar(tx, false);
    if (tx.status !== "awaiting_approval") return structuredClone(tx);
    if (code !== this.s.codigos[transactionId]) throw new Error("Código incorrecto");
    tx.status = "pending";
    return structuredClone(tx);
  }

  async simulado_leer_codigo({ transactionId }: { transactionId: string }): Promise<string> {
    return this.s.codigos[transactionId] ?? Promise.reject(new Error(`No hay código para ${transactionId}`));
  }

  async simulado_congelar_tarjeta() { this.llamadas.push("simulado_congelar_tarjeta"); this.s.tarjetaCongelada = true; return this.tarjeta(); }
  async simulado_estado_tarjeta() { this.llamadas.push("simulado_estado_tarjeta"); return this.tarjeta(); }

  private tarjeta() { return { estado: this.s.tarjetaCongelada ? ("congelada" as const) : ("activa" as const) }; }
  private confirmar(tipo: "swap" | "transfer", id: string): T.TransaccionBelo {
    this.llamadas.push(tipo === "swap" ? "belo_confirm_swap" : "belo_confirm_transfer");
    const falla = this.fallas.shift();
    if (falla === "antes") throw new ErrorConexion("Sin conexión con Belo");
    const existente = this.s.transacciones.find((t) => t.id === id);
    if (existente) return structuredClone(existente);
    const cot = this.s.cotizaciones[id];
    if (!cot || cot.tipo !== tipo) throw new Error(`No existe la cotización ${id}`);
    if (this.ahora() > Date.parse(cot.expiresAt)) throw new Error("La cotización venció; pedí una nueva");
    const metadata: Record<string, string> = tipo === "swap"
      ? { pairCode: "USDC/COLt", baseCurrency: "COLt", baseAmount: cot.baseAmount ?? "0.00" }
      : { address: cot.address ?? "", addressType: cot.addressType ?? "" };
    const tx: T.TransaccionBelo = {
      id, type: tipo, status: "awaiting_approval", currency: "USDC", amount: centesimosATexto(cot.montoUsdc),
      createdAt: new Date(this.ahora()).toISOString(), metadata,
      approval: { url: `https://aprobar.belo-zap.test/${id}`, expiresAt: new Date(this.ahora() + VIGENCIA_MS).toISOString() },
    };
    this.s.transacciones.push(tx);
    this.s.codigos[id] = this.generarCodigo();
    if (falla === "despues") throw new ErrorConexion("Se cortó la conexión antes de la respuesta");
    return structuredClone(tx);
  }

  /** Vence el link a los 15 min; al consultar una "pending", se liquida (success o failed). */
  private actualizar(tx: T.TransaccionBelo, liquidar: boolean): void {
    if (tx.status === "awaiting_approval" && tx.approval && this.ahora() > Date.parse(tx.approval.expiresAt)) {
      tx.status = "failed";
      tx.failureReason = "approval_expired";
    } else if (tx.status === "pending" && liquidar) {
      if (textoACentesimos(tx.amount) > this.saldoUsdc()) {
        tx.status = "failed";
        tx.failureReason = "insufficient_funds";
      } else {
        tx.status = "success";
        tx.createdAt = this.siguienteFecha();
      }
    }
  }
  private nuevaCotizacion(c: Omit<Cotizacion, "id" | "expiresAt">): Cotizacion {
    this.s.contador += 1;
    const cot = { ...c, id: `tx_${String(this.s.contador).padStart(3, "0")}`, expiresAt: new Date(this.ahora() + VIGENCIA_MS).toISOString() };
    this.s.cotizaciones[cot.id] = cot;
    return cot;
  }
  private validarMonto(texto: string): number {
    const monto = textoACentesimos(texto);
    if (monto === 0) throw new Error("El monto debe ser mayor que cero");
    if (monto > this.saldoUsdc()) throw sinSaldo(); // el real valida el saldo antes de cotizar
    return monto;
  }
  private exitosas() { return this.s.transacciones.filter((t) => t.status === "success"); }
  private saldoUsdc(): number {
    return this.exitosas().reduce((s, t) => s + (t.type === "deposit" ? 1 : -1) * textoACentesimos(t.amount), USDC_BASE);
  }

  private siguienteFecha(): string {
    const fechas = [...TRANSACCIONES_BASE, ...this.exitosas()].map((t) => Date.parse(t.createdAt));
    return new Date(Math.max(Math.max(...fechas) + PASO_MS, FECHA_DEMO)).toISOString().replace(".000Z", "Z");
  }
}
