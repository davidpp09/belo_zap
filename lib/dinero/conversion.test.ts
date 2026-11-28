import { describe, expect, it } from "vitest";
import { convertirEnCop, copACentavosUsd } from "./conversion";

describe("copACentavosUsd: pesos → centavos de USD a la tasa simulada, sin spread", () => {
  it("COP 412.000 a 4.000 = USD 103", () => {
    expect(copACentavosUsd(412_000, 4000)).toBe(10300);
  });

  it("es la inversa de convertirEnCop (USD 1.200 ida y vuelta)", () => {
    expect(copACentavosUsd(convertirEnCop(120000, 4000), 4000)).toBe(120000);
  });

  it("redondea al centavo, la mitad hacia arriba", () => {
    expect(copACentavosUsd(20, 4000)).toBe(1); // 0,5 centavos → 1
    expect(copACentavosUsd(19, 4000)).toBe(0); // 0,475 → 0
    expect(copACentavosUsd(4000, 3987.55)).toBe(100); // 100,31… → 100
  });

  it("rechaza pesos no enteros o negativos y tasas inválidas", () => {
    expect(() => copACentavosUsd(10.5, 4000)).toThrow();
    expect(() => copACentavosUsd(-1, 4000)).toThrow();
    expect(() => copACentavosUsd(100, 0)).toThrow();
    expect(() => copACentavosUsd(100, 4000.123)).toThrow();
  });
});

describe("convertirEnCop: USD × tasa, sin spread, en pesos enteros", () => {
  it("USD 1.200 a 4.000 = 4.800.000 pesos", () => {
    expect(convertirEnCop(120000, 4000)).toBe(4_800_000);
  });

  it("maneja centavos: USD 0,03 a 4.000 = 120 pesos", () => {
    expect(convertirEnCop(3, 4000)).toBe(120);
  });

  it("acepta tasas con hasta 2 decimales y redondea al peso", () => {
    expect(convertirEnCop(100, 3987.55)).toBe(3988); // 3.987,55 → 3.988
    expect(convertirEnCop(120000, 3987.55)).toBe(4_785_060);
  });

  it("cero se convierte en cero", () => {
    expect(convertirEnCop(0, 4000)).toBe(0);
  });

  it("rechaza tasas no positivas, no finitas o con más de 2 decimales", () => {
    expect(() => convertirEnCop(100, 0)).toThrow();
    expect(() => convertirEnCop(100, -4000)).toThrow();
    expect(() => convertirEnCop(100, Number.NaN)).toThrow();
    expect(() => convertirEnCop(100, 4000.123)).toThrow();
  });

  it("rechaza montos que no son centavos enteros", () => {
    expect(() => convertirEnCop(1.5, 4000)).toThrow();
  });
});
