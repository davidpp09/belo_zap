import { describe, expect, it } from "vitest";
import reglasDefault from "@/data/reglas.default.json";
import type { Reglas } from "@/lib/contrato";
import { calcularReparto, type RepartoAplicado } from "./reparto";

const reglas: Reglas = reglasDefault;
const usd = (n: number) => Math.round(n * 100);

function aplicado(cobro: number, cubierto: number): RepartoAplicado {
  const r = calcularReparto(usd(cobro), usd(cubierto), reglas);
  if (!r.aplica) throw new Error("se esperaba reparto");
  return r;
}

function sumaCuadra(r: RepartoAplicado, cobro: number) {
  expect(r.impuestos + r.ahorro + r.convertir + r.libre).toBe(cobro);
}

describe("calcularReparto: casos de prueba del PRD", () => {
  it("caso 1: USD 3.000, cubierto 0", () => {
    const r = aplicado(3000, 0);
    expect(r).toMatchObject({
      impuestos: usd(750), ahorro: usd(450), convertir: usd(1200), libre: usd(600),
      noConvertido: usd(1800), fugaEvitada: usd(27), faltaParaGastos: 0,
    });
    sumaCuadra(r, usd(3000));
  });

  it("caso 2: USD 3.000, cubierto 800", () => {
    const r = aplicado(3000, 800);
    expect(r).toMatchObject({
      impuestos: usd(750), ahorro: usd(450), convertir: usd(400), libre: usd(1400),
      fugaEvitada: usd(39), faltaParaGastos: 0,
    });
    sumaCuadra(r, usd(3000));
  });

  it("caso 3: USD 3.000, cubierto 1.200", () => {
    const r = aplicado(3000, 1200);
    expect(r).toMatchObject({ convertir: 0, libre: usd(1800), fugaEvitada: usd(45), faltaParaGastos: 0 });
    sumaCuadra(r, usd(3000));
  });

  it("caso 4: USD 1.000, cubierto 0 → faltan USD 600", () => {
    const r = aplicado(1000, 0);
    expect(r).toMatchObject({
      impuestos: usd(250), ahorro: usd(150), convertir: usd(600), libre: 0, faltaParaGastos: usd(600),
    });
    sumaCuadra(r, usd(1000));
  });

  it("caso 5: USD 400 bajo el umbral → sin reparto, solo aviso", () => {
    const r = calcularReparto(usd(400), 0, reglas);
    expect(r.aplica).toBe(false);
    if (!r.aplica) expect(r.motivo).toBe("bajo_umbral");
  });

  it("caso 6: USD 2.000,03 → libre 0,03 y la suma es exacta", () => {
    const r = aplicado(2000.03, 0);
    expect(r).toMatchObject({ impuestos: 50000, ahorro: 30000, convertir: 120000, libre: 3 });
    sumaCuadra(r, 200003);
  });
});

describe("calcularReparto: bordes", () => {
  it("un cobro igual al umbral sí aplica el reparto", () => {
    expect(calcularReparto(reglas.umbralCobro, 0, reglas).aplica).toBe(true);
  });

  it("cubierto mayor que los gastos fijos no da conversión negativa", () => {
    const r = aplicado(3000, 5000);
    expect(r.convertir).toBe(0);
    expect(r.faltaParaGastos).toBe(0);
  });

  it("la suma cuadra para montos con centavos raros", () => {
    for (const c of [50001, 77777, 123457, 999999, 314159]) {
      const r = calcularReparto(c, 0, reglas);
      if (r.aplica) sumaCuadra(r, c);
    }
  });

  it("rechaza montos que no son centavos enteros o son negativos", () => {
    expect(() => calcularReparto(100.5, 0, reglas)).toThrow();
    expect(() => calcularReparto(-100, 0, reglas)).toThrow();
    expect(() => calcularReparto(300000, -1, reglas)).toThrow();
  });

  it("rechaza reglas donde impuestos + ahorro superan el 100 %", () => {
    expect(() => calcularReparto(300000, 0, { ...reglas, impuestosPct: 70, ahorroPct: 40 })).toThrow();
  });
});
