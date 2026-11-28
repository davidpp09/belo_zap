// Flujo real de Belo en el servicio: aprobar → esperando_aprobacion (link + código) → procesando → confirmada.
import { describe, expect, it, vi } from "vitest";
import escenarios from "@/data/escenarios.json";
import type { PropuestaReparto, ResultadoCobro } from "@/lib/contrato";
import { almacenMemoria, type Almacen } from "@/lib/persistencia/almacen";
import { ServicioBeloZap } from "./servicio";

const MIN = 60_000;
let n = 0;
function crear(almacen: Almacen = almacenMemoria(), reloj?: () => number) {
  return new ServicioBeloZap({ almacen, dormir: async () => {}, nuevaLlave: () => `idem_belo_${++n}`, reloj });
}
async function propuestaDe(r: Promise<ResultadoCobro>): Promise<PropuestaReparto> {
  const x = await r;
  if (x.tipo !== "propuesta") throw new Error(x.tipo);
  return x.propuesta;
}
const usdc = async (s: ServicioBeloZap) => (await s.obtenerSaldos()).saldos.find((x) => x.moneda === "USDC")?.disponible;
const colt = async (s: ServicioBeloZap) => (await s.obtenerSaldos()).saldos.find((x) => x.moneda === "COLt")?.disponible;
const veces = (s: ServicioBeloZap, herramienta: string) => s.mcp.llamadas.filter((l) => l === herramienta).length;

describe("propuesta: aprobar pide la conversión en Belo y espera el link", () => {
  it("aprobar → esperando_aprobacion con link, vencimiento de 15 min y código; nada se mueve todavía", async () => {
    let ahora = Date.parse("2026-11-28T15:00:00Z");
    const s = crear(almacenMemoria(), () => ahora);
    const p = await propuestaDe(s.simularCobro(300000));
    const e = await s.aprobar(p.id, p.llaveIdempotencia);
    expect(e.estado).toBe("esperando_aprobacion");
    expect(e.aprobacionBelo).toMatchObject({ link: expect.stringMatching(/^https:\/\/aprobar\.belo-zap\.test\//), venceEn: "2026-11-28T15:15:00.000Z" });
    expect(e.aprobacionBelo?.codigoDemo).toMatch(/^\d{6}$/);
    expect(e.explicacion).toMatch(/link/i);
    expect(e.explicacion).toMatch(/código/i);
    expect(veces(s, "belo_preview_swap")).toBeGreaterThanOrEqual(1);
    expect(veces(s, "belo_confirm_swap")).toBe(1);
    expect(await colt(s)).toBe(412000);
    ahora += MIN;
  });

  it("con el código correcto pasa a procesando; al consultar queda confirmada y los saldos cambian", async () => {
    const s = crear();
    const p = await propuestaDe(s.simularCobro(300000));
    const e = await s.aprobar(p.id, p.llaveIdempotencia);
    await expect(s.aprobarConCodigo(p.id, "000000")).rejects.toThrow(/código/i);
    const proc = await s.aprobarConCodigo(p.id, e.aprobacionBelo!.codigoDemo!);
    expect(proc).toMatchObject({ tipo: "propuesta", propuesta: { estado: "procesando" } });
    const fin = await s.consultarOperacion(p.id);
    if (fin.tipo !== "propuesta") throw new Error(fin.tipo);
    expect(fin.propuesta.estado).toBe("confirmada");
    expect(fin.propuesta.explicacion).toContain("COLt 4.800.000");
    expect(fin.propuesta.evidencia).toContain(e.aprobacionBelo!.transaccionId);
    expect(await usdc(s)).toBe(51404 + 300000 - 120000);
    expect(await colt(s)).toBe(412000 + 4_800_000);
    const traza = (await s.obtenerTraza(p.id)).map((t) => t.accion).join("\n");
    expect(traza).toMatch(/código del correo/);
    expect(traza).toMatch(/alcancías/); // apartar en alcancías queda marcado como simulado
  });

  it("si el link vence (15 min), consultar la deja cancelada sin mover nada", async () => {
    let ahora = Date.parse("2026-11-28T15:00:00Z");
    const s = crear(almacenMemoria(), () => ahora);
    const p = await propuestaDe(s.simularCobro(300000));
    await s.aprobar(p.id, p.llaveIdempotencia);
    ahora += 16 * MIN;
    const r = await s.consultarOperacion(p.id);
    if (r.tipo !== "propuesta") throw new Error(r.tipo);
    expect(r.propuesta.estado).toBe("cancelada");
    expect(r.propuesta.explicacion).toMatch(/venció/i);
    expect(await colt(s)).toBe(412000);
    expect(s.colaFallos()).toHaveLength(0);
  });

  it("aprobar dos veces no pide dos conversiones en Belo", async () => {
    const s = crear();
    const p = await propuestaDe(s.simularCobro(300000));
    const a = await s.aprobar(p.id, p.llaveIdempotencia);
    const b = await s.aprobar(p.id, p.llaveIdempotencia);
    expect(b).toEqual(a);
    expect(veces(s, "belo_confirm_swap")).toBe(1);
  });

  it("tras recargar la página, el código sigue sirviendo", async () => {
    const almacen = almacenMemoria();
    const s1 = crear(almacen);
    const p = await propuestaDe(s1.simularCobro(300000));
    const e = await s1.aprobar(p.id, p.llaveIdempotencia);
    const s2 = crear(almacen);
    await s2.aprobarConCodigo(p.id, e.aprobacionBelo!.codigoDemo!);
    const r = await s2.consultarOperacion(p.id);
    expect(r.tipo === "propuesta" && r.propuesta.estado).toBe("confirmada");
  });

  it("no se puede usar un código sobre algo que no espera aprobación; consultar algo pendiente no cambia nada", async () => {
    const s = crear();
    const p = await propuestaDe(s.simularCobro(300000));
    await expect(s.aprobarConCodigo(p.id, "123456")).rejects.toThrow();
    expect(await s.consultarOperacion(p.id)).toEqual({ tipo: "propuesta", propuesta: p });
  });
});

describe("envío: preview_transfer por BELOTAG → confirm_transfer → aprobación en Belo", () => {
  it("caso 9 completo: esperando_aprobacion → procesando → confirmada, con movimiento y saldo", async () => {
    const s = crear();
    const r = await s.revisarEnvio(escenarios.pedidoLegitimo.texto);
    const e = await s.aprobarEnvio(r.id, r.llaveIdempotencia);
    expect(e.estado).toBe("esperando_aprobacion");
    expect(veces(s, "belo_preview_transfer")).toBe(1);
    expect(veces(s, "belo_confirm_transfer")).toBe(1);
    expect(await usdc(s)).toBe(51404);
    const proc = await s.aprobarConCodigo(r.id, e.aprobacionBelo!.codigoDemo!);
    expect(proc).toMatchObject({ tipo: "envio", revision: { estado: "procesando" } });
    const fin = await s.consultarOperacion(r.id);
    expect(fin).toMatchObject({ tipo: "envio", revision: { estado: "confirmada" } });
    expect((await s.obtenerMovimientos(1))[0]).toMatchObject({ tipo: "envio", monto: 30000, contraparte: "Mamá (belotag $marthab)" });
    expect(await usdc(s)).toBe(51404 - 30000);
  });
});

describe("aprobacionBelo trae los datos de la tarjeta de Belo, ya calculados", () => {
  it("conversión: recibe COLt, descuenta USDC, precio legible y comisión incluida en el precio", async () => {
    const s = crear();
    const p = await propuestaDe(s.simularCobro(300000));
    const e = await s.aprobar(p.id, p.llaveIdempotencia);
    expect(e.aprobacionBelo).toMatchObject({
      recibe: { monto: 4_800_000, moneda: "COLt" },
      descuenta: { monto: 120000, moneda: "USDC", origen: "Tu saldo en USDC de Belo" },
      precio: "1 USDC = 4.000 COLt",
      destino: null,
      comision: null,
      notaComision: "Incluida en el precio",
    });
  });

  it("envío: recibe y descuenta USDC, destino y comisión explícita; sin precio", async () => {
    const s = crear();
    const r = await s.revisarEnvio(escenarios.pedidoLegitimo.texto);
    const e = await s.aprobarEnvio(r.id, r.llaveIdempotencia);
    expect(e.aprobacionBelo).toMatchObject({
      recibe: { monto: 30000, moneda: "USDC" },
      descuenta: { monto: 30000, moneda: "USDC", origen: "Tu saldo en USDC de Belo" },
      precio: null,
      destino: "Mamá (belotag $marthab)",
      comision: { monto: 0, moneda: "USDC" },
      notaComision: null,
    });
  });
});

describe("lecturas instantáneas para recargar la UI", () => {
  it("obtenerPropuesta y obtenerRevision devuelven lo guardado sin llamar a la IA, también tras recargar", async () => {
    const almacen = almacenMemoria();
    const ia = { nombre: "espia", interpretarPedido: vi.fn(async () => { throw new Error("no"); }), redactarExplicacion: vi.fn(async () => "x") };
    const s1 = new ServicioBeloZap({ almacen, dormir: async () => {}, nuevaLlave: () => `idem_lect_${++n}` });
    const p = await propuestaDe(s1.simularCobro(300000));
    const r = await s1.revisarEnvio(escenarios.pedidoEstafa.texto);
    const s2 = new ServicioBeloZap({ almacen, dormir: async () => {}, ia });
    expect(await s2.obtenerPropuesta(p.id)).toEqual(p);
    expect(await s2.obtenerRevision(r.id)).toEqual(r);
    expect(await s2.obtenerRevision("esc_999")).toBeUndefined();
    expect(ia.interpretarPedido).not.toHaveBeenCalled();
    expect(ia.redactarExplicacion).not.toHaveBeenCalled();
  });
});

describe("saldo insuficiente al liquidar", () => {
  it("si al liquidar ya no alcanza el saldo, queda fallida con el motivo en español", async () => {
    const s = crear();
    const p = await propuestaDe(s.simularCobro(300000)); // USDC: 3.514,04
    const ep = await s.aprobar(p.id, p.llaveIdempotencia); // pide convertir 1.200
    const r = await s.revisarEnvio("mandale 3.000 a mi mamá"); // con historial: pendiente
    const er = await s.aprobarEnvio(r.id, r.llaveIdempotencia); // 3.000 alcanzan hoy
    expect(er.estado).toBe("esperando_aprobacion");
    await s.aprobarConCodigo(p.id, ep.aprobacionBelo!.codigoDemo!);
    await s.consultarOperacion(p.id); // se liquida la conversión: quedan 2.314,04
    await s.aprobarConCodigo(r.id, er.aprobacionBelo!.codigoDemo!);
    const fin = await s.consultarOperacion(r.id);
    if (fin.tipo !== "envio") throw new Error(fin.tipo);
    expect(fin.revision.estado).toBe("fallida");
    expect(fin.revision.explicacion).toContain("No te alcanza el saldo para esta operación");
    expect(fin.revision.explicacion).not.toMatch(/insufficient/i);
    expect(await usdc(s)).toBe(351404 - 120000);
  });
});

describe("lo simulado", () => {
  it("congelar la tarjeta funciona en la demo con una herramienta simulado_*", async () => {
    const s = crear();
    expect(await s.congelarTarjeta()).toEqual({ congelada: true });
    expect(s.mcp.llamadas).toContain("simulado_congelar_tarjeta");
  });
});
