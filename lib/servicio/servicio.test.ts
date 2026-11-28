import { describe, expect, it } from "vitest";
import reglasDefault from "@/data/reglas.default.json";
import escenarios from "@/data/escenarios.json";
import { almacenMemoria, type Almacen } from "@/lib/persistencia/almacen";
import type { PropuestaReparto, ResultadoCobro } from "@/lib/contrato";
import { aprobarHastaConfirmar } from "./ayudas-prueba";
import { ServicioBeloZap } from "./servicio";

function crear(almacen: Almacen = almacenMemoria()) {
  let n = 0;
  return new ServicioBeloZap({ almacen, dormir: async () => {}, nuevaLlave: () => `idem_test_${++n}` });
}
async function propuestaDe(r: Promise<ResultadoCobro>): Promise<PropuestaReparto> {
  const x = await r;
  if (x.tipo !== "propuesta") throw new Error(`se esperaba propuesta, llegó ${x.tipo}`);
  return x.propuesta;
}
const rampCalls =(s: ServicioBeloZap) => s.mcp.llamadas.filter((l) => l === "belo_confirm_swap").length;

describe("ServicioBeloZap: flujo de la demo", () => {
  it("cobro → propuesta pendiente → aprobar → link de Belo → confirmada con traza", async () => {
    const s = crear();
    const p = await propuestaDe(s.simularCobro(300000));
    expect(p.estado).toBe("pendiente");
    const c = await aprobarHastaConfirmar(s, p);
    expect(c.estado).toBe("confirmada");
    expect(c.explicacion).toContain("COLt 4.800.000");
    const traza = await s.obtenerTraza(p.id);
    // reglas → persona aprueba en Belo Zap → persona aprueba en Belo con el código → Belo confirma
    expect(traza.map((t) => t.agente)).toEqual(["orquestador", "explorer", "shadow", "juez", "persona", "persona", "explorer"]);
  });

  it("caso 7: aprobar dos veces con la misma llave ejecuta una sola vez", async () => {
    const s = crear();
    const p = await propuestaDe(s.simularCobro(300000));
    const a = await s.aprobar(p.id, p.llaveIdempotencia);
    const b = await s.aprobar(p.id, p.llaveIdempotencia);
    expect(b).toEqual(a);
    expect(rampCalls(s)).toBe(1);
  });

  it("caso 7 concurrente: dos clics simultáneos ejecutan una vez", async () => {
    const s = crear();
    const p = await propuestaDe(s.simularCobro(300000));
    const [a, b] = await Promise.all([s.aprobar(p.id, p.llaveIdempotencia), s.aprobar(p.id, p.llaveIdempotencia)]);
    expect(a.estado).toBe("esperando_aprobacion");
    expect(b).toEqual(a);
    expect(rampCalls(s)).toBe(1);
  });

  it("caso 7 tras recargar la página: el estado persistido evita la doble ejecución", async () => {
    const almacen = almacenMemoria();
    const s1 = crear(almacen);
    const p = await propuestaDe(s1.simularCobro(300000));
    await s1.aprobar(p.id, p.llaveIdempotencia);
    const s2 = crear(almacen);
    const otra = await s2.aprobar(p.id, p.llaveIdempotencia);
    expect(otra.estado).toBe("esperando_aprobacion");
    expect(rampCalls(s2)).toBe(0);
  });

  it("una llave distinta a la de la propuesta no aprueba nada", async () => {
    const s = crear();
    const p = await propuestaDe(s.simularCobro(300000));
    await expect(s.aprobar(p.id, "llave_falsa")).rejects.toThrow();
    expect(rampCalls(s)).toBe(0);
  });

  it("un segundo cobro del mes ya ve lo convertido (caso 3 integrado)", async () => {
    const s = crear();
    const p = await propuestaDe(s.simularCobro(300000));
    await aprobarHastaConfirmar(s, p); // la conversión cuenta recién cuando Belo la liquida
    const p2 = await propuestaDe(s.simularCobro(300000));
    expect(p2.reparto.convertir).toBe(0);
    expect(p2.reparto.libre).toBe(180000);
    expect(p2.fugaEvitada).toBe(4500);
  });

  it("caso 5: bajo el umbral devuelve sin_propuesta con aviso, cobro y traza", async () => {
    const s = crear();
    const r = await s.simularCobro(40000);
    if (r.tipo !== "sin_propuesta") throw new Error(r.tipo);
    expect(r.motivo).toBe("bajo_umbral");
    expect(r.cobro.monto).toBe(40000);
    expect(r.explicacion).toContain("USD 500");
    expect((await s.obtenerTraza(r.operacionId)).length).toBeGreaterThan(0);
    expect(rampCalls(s)).toBe(0);
  });

  it("ajustar con un umbral mayor al cobro devuelve sin_propuesta y cancela la anterior", async () => {
    const s = crear();
    const p = await propuestaDe(s.simularCobro(300000));
    const r = await s.ajustar(p.id, { ...reglasDefault, umbralCobro: 400000 });
    expect(r.tipo).toBe("sin_propuesta");
    expect((await s.obtenerPropuesta(p.id))?.estado).toBe("cancelada");
  });
});

describe("ServicioBeloZap: rechazar y ajustar", () => {
  it("rechazar deja la propuesta cancelada y ya no se puede aprobar", async () => {
    const s = crear();
    const p = await propuestaDe(s.simularCobro(300000));
    expect((await s.rechazar(p.id)).estado).toBe("cancelada");
    await expect(s.aprobar(p.id, p.llaveIdempotencia)).rejects.toThrow();
    expect(rampCalls(s)).toBe(0);
  });

  it("ajustar cancela la anterior y genera una nueva con llave nueva y reglas nuevas", async () => {
    const s = crear();
    const p = await propuestaDe(s.simularCobro(300000));
    const nueva = await propuestaDe(s.ajustar(p.id, { ...reglasDefault, impuestosPct: 30 }));
    expect(nueva.id).not.toBe(p.id);
    expect(nueva.llaveIdempotencia).not.toBe(p.llaveIdempotencia);
    expect(nueva.cobro.id).toBe(p.cobro.id);
    expect(nueva.reparto.impuestos).toBe(90000);
    expect((await s.obtenerPropuesta(p.id))?.estado).toBe("cancelada");
    expect((await s.obtenerReglas()).impuestosPct).toBe(30);
  });

  it("guardarReglas rechaza reglas inválidas y no las guarda", async () => {
    const s = crear();
    await expect(s.guardarReglas({ ...reglasDefault, ahorroPct: 90 })).rejects.toThrow();
    expect(await s.obtenerReglas()).toEqual(reglasDefault);
  });
});

describe("ServicioBeloZap: fallas de conexión", () => {
  it("si la red no vuelve, queda desconocida y va a la cola de fallos", async () => {
    const s = crear();
    const p = await propuestaDe(s.simularCobro(300000));
    s.mcp.inyectarFallas(["antes", "antes", "antes", "antes", "antes"]);
    const r = await s.aprobar(p.id, p.llaveIdempotencia);
    expect(r.estado).toBe("desconocida");
    expect(s.colaFallos()).toHaveLength(1);
  });

  it("revalidar una desconocida reconfirma la misma transacción en Belo, sin pedir otra conversión", async () => {
    const s = crear();
    const p = await propuestaDe(s.simularCobro(300000));
    s.mcp.inyectarFallas(["despues", "antes", "antes", "antes", "antes"]);
    expect((await s.aprobar(p.id, p.llaveIdempotencia)).estado).toBe("desconocida");
    const r = await s.revalidar(p.id);
    expect(r.estado).toBe("esperando_aprobacion");
    await s.aprobarConCodigo(p.id, r.aprobacionBelo!.codigoDemo!);
    const fin = await s.consultarOperacion(p.id);
    expect(fin.tipo === "propuesta" && fin.propuesta.estado).toBe("confirmada");
    const conversiones = (await s.mcp.movimientos()).filter((m) => m.tipo === "conversion");
    expect(conversiones).toHaveLength(4); // 3 históricas + 1
    expect(s.colaFallos()).toHaveLength(0);
  });

  it("un corte momentáneo se reintenta y la conversión queda pedida en Belo", async () => {
    const s = crear();
    const p = await propuestaDe(s.simularCobro(300000));
    s.mcp.inyectarFallas(["antes", "antes"]);
    expect((await s.aprobar(p.id, p.llaveIdempotencia)).estado).toBe("esperando_aprobacion");
    expect(rampCalls(s)).toBe(3);
  });
});

describe("ServicioBeloZap: escudo y tarjeta", () => {
  it("caso 8 de punta a punta y congelar tarjeta", async () => {
    const s = crear();
    const r = await s.revisarEnvio(escenarios.pedidoEstafa.texto);
    expect(r.estado).toBe("bloqueada");
    expect(rampCalls(s)).toBe(0);
    expect(await s.congelarTarjeta()).toEqual({ congelada: true });
    expect((await s.obtenerTraza(r.id)).length).toBeGreaterThan(0);
  });

  it("caso 9 de punta a punta", async () => {
    const r = await crear().revisarEnvio(escenarios.pedidoLegitimo.texto);
    expect(r.estado).toBe("pendiente");
    expect(r.senales).toEqual([]);
  });
});
