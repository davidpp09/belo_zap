import { describe, expect, it } from "vitest";
import { formatearMontoMoneda, formatearRestante } from "./formato";

describe("formatearMontoMoneda", () => {
  it("muestra USDC en centavos con su moneda", () => {
    expect(formatearMontoMoneda({ monto: 120000, moneda: "USDC" })).toBe("USDC 1.200");
  });

  it("muestra COLt en unidades enteras", () => {
    expect(formatearMontoMoneda({ monto: 4800000, moneda: "COLt" })).toBe("COLt 4.800.000");
  });

  it("muestra una comisión en cero sin inventar decimales", () => {
    expect(formatearMontoMoneda({ monto: 0, moneda: "USDC" })).toBe("USDC 0");
  });
});

describe("formatearRestante", () => {
  it("da minutos y segundos con dos dígitos", () => {
    expect(formatearRestante(872_000)).toBe("14:32");
    expect(formatearRestante(65_000)).toBe("1:05");
  });

  it("no baja de cero cuando el link ya venció", () => {
    expect(formatearRestante(-3_000)).toBe("0:00");
  });
});
