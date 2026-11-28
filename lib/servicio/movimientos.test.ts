import { describe, expect, it } from "vitest";
import type { PropuestaReparto, ResultadoCobro } from "@/lib/contrato";
import { almacenMemoria, type Almacen } from "@/lib/persistencia/almacen";
import { ultimosMovimientos } from "./movimientos";
import { aprobarHastaConfirmar } from "./ayudas-prueba";
import { ServicioBeloZap } from "./servicio";

function crear(almacen: Almacen = almacenMemoria()) {
  let n = 0;
  return new ServicioBeloZap({ almacen, dormir: async () => {}, nuevaLlave: () => `idem_movs_${++n}` });
}

async function propuestaDe(r: Promise<ResultadoCobro>): Promise<PropuestaReparto> {
  const x = await r;
  if (x.tipo !== "propuesta") throw new Error(x.tipo);
  return x.propuesta;
}

describe("obtenerMovimientos: últimos movimientos para el inicio", () => {
  it("por defecto trae los 10 más recientes, del más nuevo al más viejo", async () => {
    const movs = await crear().obtenerMovimientos();
    expect(movs).toHaveLength(10);
    expect(movs[0]).toMatchObject({ id: "mov_040", tipo: "envio", monto: 10000, contraparte: "Mamá (belotag $marthab)" });
    const fechas = movs.map((m) => m.fecha);
    expect(fechas).toEqual([...fechas].sort().reverse());
  });

  it("trae montos en centavos enteros y moneda, listos para formatear en la UI", async () => {
    for (const m of await crear().obtenerMovimientos(40)) {
      expect(Number.isInteger(m.monto)).toBe(true);
      expect(m.moneda).toBe("USDC");
    }
  });

  it("incluye el cobro de la demo y, cuando Belo la liquida, la conversión", async () => {
    const svc = crear();
    const p = await propuestaDe(svc.simularCobro(300000));
    expect((await svc.obtenerMovimientos(1))[0]).toMatchObject({ id: "mov_041", tipo: "cobro", monto: 300000 });
    await aprobarHastaConfirmar(svc, p); // la conversión aparece cuando Belo la liquida
    const [conversion, cobro] = await svc.obtenerMovimientos(2);
    expect(conversion).toMatchObject({ tipo: "conversion", monto: 120000 });
    expect(cobro.id).toBe("mov_041");
  });

  it("respeta el límite y rechaza límites fuera de 1–50", async () => {
    const svc = crear();
    expect(await svc.obtenerMovimientos(3)).toHaveLength(3);
    expect(await svc.obtenerMovimientos(50)).toHaveLength(40); // solo hay 40
    for (const malo of [0, -1, 51, 2.5, Number.NaN]) await expect(svc.obtenerMovimientos(malo)).rejects.toThrow();
  });

  it("sobrevive a una recarga y devuelve copias", async () => {
    const almacen = almacenMemoria();
    const s1 = crear(almacen);
    await s1.simularCobro(300000);
    const movs = await crear(almacen).obtenerMovimientos(5);
    expect(movs).toEqual(await s1.obtenerMovimientos(5));
    movs[0].monto = 0;
    expect((await s1.obtenerMovimientos(1))[0].monto).toBe(300000);
  });
});

describe("ultimosMovimientos", () => {
  it("con la misma fecha desempata por ID descendente", () => {
    const base = { tipo: "envio" as const, monto: 100, moneda: "USDC" as const, contraparte: "x" };
    const r = ultimosMovimientos([
      { ...base, id: "mov_001", fecha: "2026-11-01T00:00:00Z" },
      { ...base, id: "mov_003", fecha: "2026-11-02T00:00:00Z" },
      { ...base, id: "mov_002", fecha: "2026-11-02T00:00:00Z" },
    ], 3);
    expect(r.map((m) => m.id)).toEqual(["mov_003", "mov_002", "mov_001"]);
  });
});
