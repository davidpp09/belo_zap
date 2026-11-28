// MCP simulado: lee data/ y guarda lo nuevo en memoria. Nada de dinero real.
import actividad from "@/data/account.activity.json";
import saldos from "@/data/account.balances.json";
import escenarios from "@/data/escenarios.json";
import fx from "@/data/exchange.fx.json";
import type { Centavos, Movimiento } from "@/lib/contrato";
import { convertirEnColt } from "@/lib/dinero/conversion";
import { asegurarEntero } from "@/lib/dinero/centavos";
import { ErrorConexion } from "@/lib/operaciones/reintentos";
import type { McpBelo, RespuestaSaldos, ResultadoEnvio, ResultadoRamp, SnapshotMcp } from "./tipos";

const BASE = actividad.movimientos as Movimiento[];
const SALDO_USDC_BASE = saldos.saldos.find((s) => s.moneda === "USDC")?.disponible ?? 0;
const SALDO_COLT_BASE = saldos.saldos.find((s) => s.moneda === "COLt")?.disponible ?? 0;
const FECHA_DEMO = Date.parse(escenarios.cobroDemo.fecha);
const PASO_MS = 5 * 60 * 1000;

export type Falla = "antes" | "despues";

export const snapshotVacio = (): SnapshotMcp => ({ movimientosNuevos: [], tarjetaCongelada: false, rampHechas: {}, enviosHechos: {} });

export class McpSimulado implements McpBelo {
  readonly llamadas: string[] = [];
  private fallas: Falla[] = [];
  private s: SnapshotMcp;

  constructor(snapshot: Partial<SnapshotMcp> = snapshotVacio()) {
    this.s = { ...snapshotVacio(), ...structuredClone(snapshot) };
  }

  exportar(): SnapshotMcp {
    return structuredClone(this.s);
  }

  /** Para tests y demo: las próximas llamadas que mueven dinero fallan por "red". */
  inyectarFallas(fallas: Falla[]): void {
    this.fallas.push(...fallas);
  }

  /** Evento de la demo (no es una herramienta del MCP): entra un cobro. */
  simularCobroEntrante(monto: Centavos, contraparte: string, canal: Movimiento["canal"]): Movimiento {
    asegurarEntero(monto, "El cobro");
    if (monto === 0) throw new RangeError("El cobro debe ser mayor que cero");
    return this.agregar({ tipo: "cobro", monto, moneda: "USDC", contraparte, canal });
  }

  async accountActivity(): Promise<Movimiento[]> {
    this.llamadas.push("account.activity");
    return structuredClone([...BASE, ...this.s.movimientosNuevos]);
  }

  async accountBalances(): Promise<RespuestaSaldos> {
    this.llamadas.push("account.balances");
    let cop = SALDO_COLT_BASE;
    for (const r of Object.values(this.s.rampHechas)) cop += r.recibidoColt;
    const ultimo = this.s.movimientosNuevos.at(-1)?.fecha;
    return {
      saldos: [{ moneda: "USDC", disponible: this.saldoUsdc() }, { moneda: "COLt", disponible: cop }],
      actualizado: ultimo && ultimo > saldos.actualizado ? ultimo : saldos.actualizado,
    };
  }

  async exchangeFx(par: "USDC/COLt") {
    this.llamadas.push("exchange.fx");
    return { par, tasa: fx.tasa };
  }

  async rampFiatCrypto({ llaveIdempotencia, montoUsd }: { llaveIdempotencia: string; montoUsd: Centavos }): Promise<ResultadoRamp> {
    this.llamadas.push("ramp.fiat_crypto");
    const falla = this.fallas.shift();
    if (falla === "antes") throw new ErrorConexion("Sin conexión con Belo");
    const previa = this.s.rampHechas[llaveIdempotencia];
    if (previa) return { ...previa };

    asegurarEntero(montoUsd, "El monto a convertir");
    if (montoUsd > this.saldoUsdc()) throw new Error("Saldo USDC insuficiente para convertir");
    const mov = this.agregar({ tipo: "conversion", monto: montoUsd, moneda: "USDC", contraparte: "Conversión a COLt" });
    const r: ResultadoRamp = {
      llaveIdempotencia, movimientoId: mov.id, montoUsd, tasa: fx.tasa, recibidoColt: convertirEnColt(montoUsd, fx.tasa),
    };
    this.s.rampHechas[llaveIdempotencia] = r;
    if (falla === "despues") throw new ErrorConexion("Se cortó la conexión antes de la respuesta");
    return { ...r };
  }

  async transferSend({ llaveIdempotencia, monto, destino }: { llaveIdempotencia: string; monto: Centavos; destino: string }): Promise<ResultadoEnvio> {
    this.llamadas.push("transfer.send");
    const falla = this.fallas.shift();
    if (falla === "antes") throw new ErrorConexion("Sin conexión con Belo");
    const previo = this.s.enviosHechos[llaveIdempotencia];
    if (previo) return { ...previo };

    asegurarEntero(monto, "El monto a enviar");
    if (monto === 0) throw new Error("El monto a enviar debe ser mayor que cero");
    if (monto > this.saldoUsdc()) throw new Error("Saldo USDC insuficiente para enviar");
    const canal = destino.includes("belotag") ? "belotag" : "transferencia";
    const mov = this.agregar({ tipo: "envio", monto, moneda: "USDC", contraparte: destino, canal });
    const r: ResultadoEnvio = { llaveIdempotencia, movimientoId: mov.id, monto, destino };
    this.s.enviosHechos[llaveIdempotencia] = r;
    if (falla === "despues") throw new ErrorConexion("Se cortó la conexión antes de la respuesta");
    return { ...r };
  }

  async transactionApprove(_p: { llaveIdempotencia: string; operacionId: string }) {
    this.llamadas.push("transaction.approve");
    return { aprobada: true as const };
  }

  async cardManage(accion: "estado" | "congelar") {
    this.llamadas.push("card.manage");
    if (accion === "congelar") this.s.tarjetaCongelada = true;
    return { estado: this.s.tarjetaCongelada ? ("congelada" as const) : ("activa" as const) };
  }

  private saldoUsdc(): number {
    return this.s.movimientosNuevos.reduce((s, m) => s + (m.tipo === "cobro" ? m.monto : -m.monto), SALDO_USDC_BASE);
  }

  private agregar(m: Omit<Movimiento, "id" | "fecha">): Movimiento {
    const todos = [...BASE, ...this.s.movimientosNuevos];
    const ultima = Date.parse(todos[todos.length - 1].fecha);
    const fecha = new Date(Math.max(ultima + PASO_MS, FECHA_DEMO)).toISOString().replace(".000Z", "Z");
    const mov: Movimiento = { id: `mov_${String(todos.length + 1).padStart(3, "0")}`, fecha, ...m };
    if (mov.canal === undefined) delete mov.canal;
    this.s.movimientosNuevos.push(mov);
    return { ...mov };
  }
}
