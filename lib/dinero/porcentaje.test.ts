import { describe, expect, it } from "vitest";
import { aplicarBps, pctABps } from "./porcentaje";

describe("pctABps: porcentaje del contrato → puntos básicos enteros", () => {
  it("convierte porcentajes enteros y con decimales", () => {
    expect(pctABps(25)).toBe(2500);
    expect(pctABps(15)).toBe(1500);
    expect(pctABps(1.5)).toBe(150);
    expect(pctABps(0)).toBe(0);
    expect(pctABps(100)).toBe(10000);
  });

  it("no arrastra errores de float (0,07 % = 7 bps)", () => {
    expect(pctABps(0.07)).toBe(7);
    expect(pctABps(14.35)).toBe(1435);
  });

  it("rechaza valores fuera de 0–100, no finitos o con más de 2 decimales", () => {
    expect(() => pctABps(-1)).toThrow();
    expect(() => pctABps(100.01)).toThrow();
    expect(() => pctABps(Number.NaN)).toThrow();
    expect(() => pctABps(Number.POSITIVE_INFINITY)).toThrow();
    expect(() => pctABps(1.555)).toThrow();
  });
});

describe("aplicarBps: monto × bps en enteros", () => {
  it("floor trunca hacia abajo", () => {
    expect(aplicarBps(200003, 2500, "floor")).toBe(50000);
    expect(aplicarBps(200003, 1500, "floor")).toBe(30000);
  });

  it("round redondea la mitad hacia arriba", () => {
    expect(aplicarBps(180000, 150, "round")).toBe(2700);
    expect(aplicarBps(100, 50, "round")).toBe(1); // 0,5 → 1
    expect(aplicarBps(99, 50, "round")).toBe(0); // 0,495 → 0
  });

  it("rechaza montos que no son centavos enteros no negativos", () => {
    expect(() => aplicarBps(10.5, 100, "floor")).toThrow();
    expect(() => aplicarBps(-1, 100, "floor")).toThrow();
  });
});
