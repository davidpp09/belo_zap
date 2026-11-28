import { describe, expect, it } from "vitest";
import type { PropuestaReparto, ResultadoCobro, Saldos } from "@/lib/contrato";
import { almacenMemoria, type Almacen } from "@/lib/persistencia/almacen";
import { aprobarHastaConfirmar } from "./ayudas-prueba";
import { armarSaldos } from "./saldos";
import { ServicioBeloZap } from "./servicio";

function crear(almacen: Almacen = almacenMemoria()) {
  let n = 0;
  return new ServicioBeloZap({ almacen, dormir: async () => {}, nuevaLlave: () => `idem_saldos_${++n}` });
}

async function propuestaDe(r: Promise<ResultadoCobro>): Promise<PropuestaReparto> {
  const x = await r;
  if (x.tipo !== "propuesta") throw new Error(x.tipo);
  return x.propuesta;
}

const saldo = (s: Saldos, moneda: "USDC" | "COLt") => s.saldos.find((x) => x.moneda === moneda)?.disponible;

describe("obtenerSaldos", () => {
  it("al inicio refleja data/account.balances.json y calcula el total con la tasa simulada", async () => {
    const s = await crear().obtenerSaldos();
    expect(s.saldos).toEqual([{ moneda: "USDC", disponible: 51404 }, { moneda: "COLt", disponible: 412000 }]);
    expect(s.tasaUsdColt).toBe(4000);
    expect(s.totalEnUsd).toBe(51404 + 10300); // COLt 412.000 / 4.000 = USD 103
    expect(s.actualizado).toBe("2026-11-27T23:59:00Z");
  });

  it("tras aprobar el caso 1 refleja la conversión cuando Belo la liquida: menos USDC, más COLt", async () => {
    const svc = crear();
    const p = await propuestaDe(svc.simularCobro(300000));
    await aprobarHastaConfirmar(svc, p);
    const s = await svc.obtenerSaldos();
    expect(saldo(s, "USDC")).toBe(51404 + 300000 - 120000);
    expect(saldo(s, "COLt")).toBe(412000 + 4_800_000);
    const conversion = (await svc.mcp.movimientos()).at(-1);
    expect(s.actualizado).toBe(conversion?.fecha);
  });

  it("convertir sin spread no cambia el total: solo suma el cobro", async () => {
    const svc = crear();
    const antes = (await svc.obtenerSaldos()).totalEnUsd;
    const p = await propuestaDe(svc.simularCobro(300000));
    expect((await svc.obtenerSaldos()).totalEnUsd).toBe(antes + 300000);
    await aprobarHastaConfirmar(svc, p);
    expect((await svc.obtenerSaldos()).totalEnUsd).toBe(antes + 300000);
  });

  it("si la persona rechaza, los pesos no cambian", async () => {
    const svc = crear();
    const p = await propuestaDe(svc.simularCobro(300000));
    await svc.rechazar(p.id);
    const s = await svc.obtenerSaldos();
    expect(saldo(s, "COLt")).toBe(412000);
    expect(saldo(s, "USDC")).toBe(51404 + 300000);
  });

  it("aprobar dos veces no duplica la conversión en los saldos", async () => {
    const svc = crear();
    const p = await propuestaDe(svc.simularCobro(300000));
    await aprobarHastaConfirmar(svc, p);
    await aprobarHastaConfirmar(svc, p);
    expect(saldo(await svc.obtenerSaldos(), "COLt")).toBe(412000 + 4_800_000);
  });

  it("los saldos sobreviven a una recarga de la página", async () => {
    const almacen = almacenMemoria();
    const s1 = crear(almacen);
    const p = await propuestaDe(s1.simularCobro(300000));
    await aprobarHastaConfirmar(s1, p);
    expect(await crear(almacen).obtenerSaldos()).toEqual(await s1.obtenerSaldos());
  });

  it("devuelve una copia: mutarla no cambia el estado", async () => {
    const svc = crear();
    const s = await svc.obtenerSaldos();
    (s.saldos[0] as { disponible: number }).disponible = 0;
    expect(saldo(await svc.obtenerSaldos(), "USDC")).toBe(51404);
  });
});

describe("armarSaldos con monedas locales", () => {
  it("deja MEXt en la lista, después de USDC y COLt, y no lo suma al total en USD (no hay tasa)", () => {
    const s = armarSaldos(
      { saldos: [{ moneda: "MEXt", disponible: 10000 }, { moneda: "USDC", disponible: 500 }], actualizado: "2026-11-28T15:00:00Z" },
      4000,
    );
    expect(s.saldos).toEqual([{ moneda: "USDC", disponible: 500 }, { moneda: "COLt", disponible: 0 }, { moneda: "MEXt", disponible: 10000 }]);
    expect(s.totalEnUsd).toBe(500);
  });
});
