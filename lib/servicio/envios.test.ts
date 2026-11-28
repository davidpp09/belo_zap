// aprobarEnvio / rechazarEnvio: solo una revisión "pendiente" se aprueba; nunca una "bloqueada".
import { describe, expect, it, vi } from "vitest";
import escenarios from "@/data/escenarios.json";
import reglasDefault from "@/data/reglas.default.json";
import type { InterpretacionIa, ProveedorIa } from "@/lib/ia/tipos";
import { almacenMemoria, type Almacen } from "@/lib/persistencia/almacen";
import { aprobarEnvioHastaConfirmar } from "./ayudas-prueba";
import { ServicioBeloZap } from "./servicio";

const MAMA = "Mamá (belotag $marthab)";
let n = 0;
const crear = (almacen: Almacen = almacenMemoria(), ia?: ProveedorIa) =>
  new ServicioBeloZap({ almacen, dormir: async () => {}, nuevaLlave: () => `idem_env_${++n}`, ia });
const envios = (s: ServicioBeloZap) => s.mcp.llamadas.filter((l) => l === "belo_confirm_transfer").length;
const usdc = async (s: ServicioBeloZap) => (await s.obtenerSaldos()).saldos.find((x) => x.moneda === "USDC")?.disponible;

describe("aprobarEnvio", () => {
  it("caso 9: aprueba el envío a mamá, deja el movimiento, descuenta el saldo y registra la traza", async () => {
    const s = crear();
    const r = await s.revisarEnvio(escenarios.pedidoLegitimo.texto);
    expect(r.estado).toBe("pendiente");
    expect(r.llaveIdempotencia).toBeTruthy();
    const ok = await aprobarEnvioHastaConfirmar(s, r);
    expect(ok.estado).toBe("confirmada");
    expect(ok.explicacion).toContain("USD 300");
    const [mov] = await s.obtenerMovimientos(1);
    expect(mov).toMatchObject({ tipo: "envio", monto: 30000, contraparte: MAMA });
    expect(await usdc(s)).toBe(51404 - 30000);
    const traza = (await s.obtenerTraza(r.id)).map((t) => `${t.agente}: ${t.accion}`).join(" | ");
    expect(traza).toMatch(/persona: Andrea aprueba el envío en Belo Zap/);
    expect(traza).toMatch(/persona: Andrea aprueba en Belo con el código del correo/);
    expect(traza).toContain(mov.id); // la transacción de Belo queda como evidencia
  });

  it("es idempotente: dos veces (o dos clics a la vez) con la misma llave, un solo envío", async () => {
    const s = crear();
    const r = await s.revisarEnvio(escenarios.pedidoLegitimo.texto);
    const [a, b] = await Promise.all([s.aprobarEnvio(r.id, r.llaveIdempotencia), s.aprobarEnvio(r.id, r.llaveIdempotencia)]);
    const c = await s.aprobarEnvio(r.id, r.llaveIdempotencia);
    expect(a).toEqual(b);
    expect(c).toEqual(a);
    expect(envios(s)).toBe(1);
  });

  it("tras recargar la página, aprobar de nuevo no envía otra vez", async () => {
    const almacen = almacenMemoria();
    const s1 = crear(almacen);
    const r = await s1.revisarEnvio(escenarios.pedidoLegitimo.texto);
    await aprobarEnvioHastaConfirmar(s1, r);
    const s2 = crear(almacen);
    expect((await s2.aprobarEnvio(r.id, r.llaveIdempotencia)).estado).toBe("confirmada");
    expect(envios(s2)).toBe(0);
    expect(await usdc(s2)).toBe(51404 - 30000);
  });

  it("caso 8: una revisión bloqueada nunca se aprueba y no mueve nada", async () => {
    const s = crear();
    const r = await s.revisarEnvio(escenarios.pedidoEstafa.texto);
    expect(r.estado).toBe("bloqueada");
    await expect(s.aprobarEnvio(r.id, r.llaveIdempotencia)).rejects.toThrow(/bloquead/i);
    expect(envios(s)).toBe(0);
    expect(s.mcp.llamadas).not.toContain("belo_confirm_swap");
    expect(await usdc(s)).toBe(51404);
  });

  it("una llave que no corresponde no aprueba nada", async () => {
    const s = crear();
    const r = await s.revisarEnvio(escenarios.pedidoLegitimo.texto);
    await expect(s.aprobarEnvio(r.id, "llave_falsa")).rejects.toThrow();
    expect(envios(s)).toBe(0);
  });

  it("si la IA endurece la decisión mientras tanto, aprobar espera y no envía", async () => {
    let soltar!: () => void;
    const compuerta = new Promise<void>((res) => { soltar = res; });
    const lectura: InterpretacionIa = { montoUsd: 300, destinoTipo: "cuenta_nueva", contacto: null, cuentaUltimos4: "4321", urgencia: true };
    const ia = {
      nombre: "lenta",
      interpretarPedido: vi.fn(async () => { await compuerta; return lectura; }),
      redactarExplicacion: vi.fn(async () => { await compuerta; return "Frené tu envío de USD 300: rompe 1 de tus reglas."; }),
    } satisfies ProveedorIa;
    const s = crear(almacenMemoria(), ia);
    const r = await s.revisarEnvio(escenarios.pedidoLegitimo.texto);
    expect(r.estado).toBe("pendiente");
    const aprobando = s.aprobarEnvio(r.id, r.llaveIdempotencia);
    soltar();
    await expect(aprobando).rejects.toThrow(/bloquead/i);
    expect(envios(s)).toBe(0);
  });

  it("si las reglas cambiaron y el envío ya no las cumple, se bloquea en vez de enviar", async () => {
    const s = crear();
    const r = await s.revisarEnvio("mandá 200 a ****8812"); // destino nuevo, bajo el límite de USD 400
    expect(r.estado).toBe("pendiente");
    await s.guardarReglas({ ...reglasDefault, escudoMaxDestinoNuevo: 10000 }); // límite USD 100
    const res = await s.aprobarEnvio(r.id, r.llaveIdempotencia);
    expect(res.estado).toBe("bloqueada");
    expect(res.puedeCongelarTarjeta).toBe(true);
    expect(envios(s)).toBe(0);
    expect((await s.obtenerTraza(r.id)).at(-1)).toMatchObject({ agente: "juez", resultado: "bloqueado" });
  });

  it("sin saldo suficiente queda fallida y no mueve nada", async () => {
    const s = crear();
    const r = await s.revisarEnvio("mandale 5.000 a mi mamá"); // con historial: sin límite, pero el saldo es USD 514,04
    expect(r.estado).toBe("pendiente");
    const res = await s.aprobarEnvio(r.id, r.llaveIdempotencia);
    expect(res.estado).toBe("fallida");
    expect(res.explicacion).toContain("No te alcanza el saldo para esta operación");
    expect(JSON.stringify(res)).not.toMatch(/insufficient|balance for this|hint/i); // nunca el texto crudo del MCP
    expect(await usdc(s)).toBe(51404);
    expect(s.colaFallos()).toHaveLength(1);
    expect(s.colaFallos()[0].motivo).toBe("No te alcanza el saldo para esta operación");
  });

  it("si la red no vuelve, queda desconocida (no fallida) y va a la cola de fallos", async () => {
    const s = crear();
    const r = await s.revisarEnvio(escenarios.pedidoLegitimo.texto);
    s.mcp.inyectarFallas(["antes", "antes", "antes", "antes", "antes"]);
    expect((await s.aprobarEnvio(r.id, r.llaveIdempotencia)).estado).toBe("desconocida");
    expect(s.colaFallos()).toHaveLength(1);
  });
});

describe("rechazarEnvio", () => {
  it("cancela una revisión pendiente; después ya no se puede aprobar; rechazar otra vez no cambia nada", async () => {
    const s = crear();
    const r = await s.revisarEnvio(escenarios.pedidoLegitimo.texto);
    const c = await s.rechazarEnvio(r.id);
    expect(c.estado).toBe("cancelada");
    expect(c.explicacion).toMatch(/no se movió nada/i);
    expect(await s.rechazarEnvio(r.id)).toEqual(c);
    await expect(s.aprobarEnvio(r.id, r.llaveIdempotencia)).rejects.toThrow();
    expect(envios(s)).toBe(0);
    expect((await s.obtenerTraza(r.id)).at(-1)).toMatchObject({ agente: "persona" });
  });

  it("una revisión bloqueada no se rechaza (ya está frenada)", async () => {
    const s = crear();
    const r = await s.revisarEnvio(escenarios.pedidoEstafa.texto);
    await expect(s.rechazarEnvio(r.id)).rejects.toThrow(/bloquead/i);
  });

  it("si la IA termina después de rechazar, no revive la revisión", async () => {
    let soltar!: () => void;
    const compuerta = new Promise<void>((res) => { soltar = res; });
    const ia = {
      nombre: "lenta",
      interpretarPedido: vi.fn(async () => { await compuerta; return { montoUsd: 300, destinoTipo: "contacto" as const, contacto: MAMA, cuentaUltimos4: null, urgencia: false }; }),
      redactarExplicacion: vi.fn(async () => { await compuerta; return "Tu envío de USD 300 a tu mamá está listo."; }),
    } satisfies ProveedorIa;
    const s = crear(almacenMemoria(), ia);
    const r = await s.revisarEnvio(escenarios.pedidoLegitimo.texto);
    await s.rechazarEnvio(r.id);
    soltar();
    expect((await s.completarRevision(r.id)).estado).toBe("cancelada");
  });
});
