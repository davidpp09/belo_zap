import { describe, expect, it } from "vitest";
import { convertirEnColt, coltACentavosUsd } from "./conversion";

describe("coltACentavosUsd: pesos → centavos de USD a la tasa simulada, sin spread", () => {
  it("COLt 412.000 a 4.000 = USD 103", () => {
    expect(coltACentavosUsd(412_000, 4000)).toBe(10300);
  });

  it("es la inversa de convertirEnColt (USD 1.200 ida y vuelta)", () => {
    expect(coltACentavosUsd(convertirEnColt(120000, 4000), 4000)).toBe(120000);
  });

  it("redondea al centavo, la mitad hacia arriba", () => {
    expect(coltACentavosUsd(20, 4000)).toBe(1); // 0,5 centavos → 1
    expect(coltACentavosUsd(19, 4000)).toBe(0); // 0,475 → 0
    expect(coltACentavosUsd(4000, 3987.55)).toBe(100); // 100,31… → 100
  });

  it("rechaza pesos no enteros o negativos y tasas inválidas", () => {
    expect(() => coltACentavosUsd(10.5, 4000)).toThrow();
    expect(() => coltACentavosUsd(-1, 4000)).toThrow();
    expect(() => coltACentavosUsd(100, 0)).toThrow();
    expect(() => coltACentavosUsd(100, 4000.123)).toThrow();
  });
});

describe("convertirEnColt: USD × tasa, sin spread, en pesos enteros", () => {
  it("USD 1.200 a 4.000 = 4.800.000 pesos", () => {
    expect(convertirEnColt(120000, 4000)).toBe(4_800_000);
  });

  it("maneja centavos: USD 0,03 a 4.000 = 120 pesos", () => {
    expect(convertirEnColt(3, 4000)).toBe(120);
  });

  it("acepta tasas con hasta 2 decimales y redondea al peso", () => {
    expect(convertirEnColt(100, 3987.55)).toBe(3988); // 3.987,55 → 3.988
    expect(convertirEnColt(120000, 3987.55)).toBe(4_785_060);
  });

  it("cero se convierte en cero", () => {
    expect(convertirEnColt(0, 4000)).toBe(0);
  });

  it("rechaza tasas no positivas, no finitas o con más de 2 decimales", () => {
    expect(() => convertirEnColt(100, 0)).toThrow();
    expect(() => convertirEnColt(100, -4000)).toThrow();
    expect(() => convertirEnColt(100, Number.NaN)).toThrow();
    expect(() => convertirEnColt(100, 4000.123)).toThrow();
  });

  it("rechaza montos que no son centavos enteros", () => {
    expect(() => convertirEnColt(1.5, 4000)).toThrow();
  });
});
