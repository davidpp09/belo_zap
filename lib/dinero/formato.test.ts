import { describe, expect, it } from "vitest";
import { formatearColt, formatearUsd } from "./formato";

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
