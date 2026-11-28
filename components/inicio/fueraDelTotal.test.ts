import { describe, expect, it } from "vitest";
import { monedasFueraDelTotal } from "./fueraDelTotal";

describe("monedasFueraDelTotal", () => {
  it("USDC y COLt suman: no hay nada fuera", () => {
    expect(monedasFueraDelTotal([
      { moneda: "USDC", disponible: 51404 },
      { moneda: "COLt", disponible: 412000 },
    ])).toEqual([]);
  });

  it("MEXt con saldo queda fuera del total", () => {
    expect(monedasFueraDelTotal([
      { moneda: "USDC", disponible: 0 },
      { moneda: "MEXt", disponible: 10000 },
    ])).toEqual(["MEXt"]);
  });

  it("una moneda local en cero no se menciona", () => {
    expect(monedasFueraDelTotal([{ moneda: "ARGt", disponible: 0 }])).toEqual([]);
  });
});
