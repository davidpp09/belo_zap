import { describe, expect, it } from "vitest";
import { convertirEnCop } from "./conversion";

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
