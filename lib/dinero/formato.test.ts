import { describe, expect, it } from "vitest";
import { formatearColt, formatearUsd, formatearMoneda } from "./formato";

describe("formatearUsd: centavos → texto en estilo es-CO", () => {
  it("omite los centavos cuando son ,00", () => {
    expect(formatearUsd(300000)).toBe("USD 3.000");
    expect(formatearUsd(2700)).toBe("USD 27");
    expect(formatearUsd(0)).toBe("USD 0");
  });

  it("muestra los centavos cuando existen", () => {
    expect(formatearUsd(200003)).toBe("USD 2.000,03");
    expect(formatearUsd(3)).toBe("USD 0,03");
    expect(formatearUsd(1549)).toBe("USD 15,49");
  });

  it("separa millones", () => {
    expect(formatearUsd(123456789)).toBe("USD 1.234.567,89");
  });
});

describe("formatearColt: pesos enteros", () => {
  it("usa punto de miles", () => {
    expect(formatearColt(4_800_000)).toBe("COLt 4.800.000");
    expect(formatearColt(120)).toBe("COLt 120");
  });
});

describe("formatearTasa: precio legible en es-CO", () => {
  it("con y sin decimales", async () => {
    const { formatearTasa } = await import("./formato");
    expect(formatearTasa(4000)).toBe("4.000");
    expect(formatearTasa(3987.55)).toBe("3.987,55");
    expect(formatearTasa(19.92)).toBe("19,92");
  });
});

describe("formatearMoneda: cada monto con su moneda real", () => {
  it("MEXt en centésimos se muestra como MEXt, nunca como USD", () => {
    expect(formatearMoneda(10000, "MEXt")).toBe("MEXt 100");
    expect(formatearMoneda(2050, "MEXt")).toBe("MEXt 20,50");
  });

  it("USD, USDC y COLt mantienen su formato", () => {
    expect(formatearMoneda(300000, "USD")).toBe("USD 3.000");
    expect(formatearMoneda(2550, "USDC")).toBe("USDC 25,50");
    expect(formatearMoneda(4800000, "COLt")).toBe("COLt 4.800.000");
  });
});
